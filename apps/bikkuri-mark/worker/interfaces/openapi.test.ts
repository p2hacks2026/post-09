import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

type Operation = {
  parameters?: unknown[];
  requestBody?: unknown;
  responses: Record<string, unknown>;
};
type OpenAPIDocument = {
  paths: Record<string, Record<string, Operation>>;
  components?: { schemas?: Record<string, unknown> };
};

async function fetchDocument(): Promise<OpenAPIDocument> {
  const res = await exports.default.fetch("http://localhost/api/v1/docs/spec.json");
  return res.json<OpenAPIDocument>();
}

function operations(doc: OpenAPIDocument) {
  return Object.entries(doc.paths).flatMap(([path, ops]) =>
    Object.entries(ops).map(([method, op]) => ({ name: `${method.toUpperCase()} ${path}`, op })),
  );
}

const validates = (op: Operation) =>
  (op.parameters?.length ?? 0) > 0 || op.requestBody !== undefined;

// 入力の文字列のうち、上限（maxLength）のないものの位置を返す
function unboundedInputStrings(doc: OpenAPIDocument): string[] {
  const boundedFormats = new Set(["uuid", "date"]);
  const found: string[] = [];
  const visit = (schema: unknown, at: string) => {
    if (typeof schema !== "object" || schema === null) return;
    const s = schema as Record<string, unknown>;
    if (typeof s.$ref === "string") {
      visit(doc.components?.schemas?.[s.$ref.replace("#/components/schemas/", "")], at);
      return;
    }
    const isString = s.type === "string" || (Array.isArray(s.type) && s.type.includes("string"));
    const bounded =
      s.maxLength !== undefined ||
      s.enum !== undefined ||
      s.const !== undefined ||
      (typeof s.format === "string" && boundedFormats.has(s.format));
    if (isString && !bounded) found.push(at);
    for (const [name, property] of Object.entries((s.properties ?? {}) as Record<string, unknown>)) {
      visit(property, at.endsWith(" ") ? `${at}${name}` : `${at}.${name}`);
    }
    visit(s.items, `${at}[]`);
    visit(s.additionalProperties, `${at}{}`);
    for (const key of ["anyOf", "oneOf", "allOf"] as const) {
      for (const member of (s[key] ?? []) as unknown[]) visit(member, at);
    }
  };
  for (const { name, op } of operations(doc)) {
    for (const parameter of (op.parameters ?? []) as { name: string; in: string; schema?: unknown }[]) {
      visit(parameter.schema, `${name} ${parameter.in} ${parameter.name}`);
    }
    const content = (op.requestBody as { content?: Record<string, { schema?: unknown }> } | undefined)?.content;
    for (const [type, media] of Object.entries(content ?? {})) {
      visit(media.schema, `${name} body ${type} `);
    }
  }
  return found.map((at) => at.trimEnd());
}

describe("unboundedInputStrings", () => {
  const docOf = (op: Operation, schemas: Record<string, unknown> = {}): OpenAPIDocument => ({
    paths: { "/items": { post: op } },
    components: { schemas },
  });

  it("パラメーターと本文の、maxLength のない文字列の位置を返す", () => {
    const doc = docOf({
      parameters: [
        { name: "q", in: "query", schema: { type: "string" } },
        { name: "id", in: "path", schema: { type: "string", maxLength: 10 } },
      ],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                name: { type: "string" },
                tags: { type: "array", items: { type: "string" } },
                note: { anyOf: [{ type: "string" }, { type: "null" }] },
                title: { type: "string", maxLength: 100 },
              },
            },
          },
        },
      },
      responses: {},
    });
    expect(unboundedInputStrings(doc)).toEqual([
      "POST /items query q",
      "POST /items body application/json name",
      "POST /items body application/json tags[]",
      "POST /items body application/json note",
    ]);
  });

  it("$ref で参照するスキーマの中も調べる", () => {
    const doc = docOf(
      {
        requestBody: { content: { "application/json": { schema: { $ref: "#/components/schemas/Item" } } } },
        responses: {},
      },
      { Item: { type: "object", properties: { name: { type: "string" } } } },
    );
    expect(unboundedInputStrings(doc)).toEqual(["POST /items body application/json name"]);
  });

  it("値の決まった文字列（enum、const）と、長さの決まった形式（uuid、date）は上限がなくてよい", () => {
    const doc = docOf({
      parameters: [
        { name: "kind", in: "query", schema: { type: "string", enum: ["a", "b"] } },
        { name: "fixed", in: "query", schema: { type: "string", const: "a" } },
        { name: "id", in: "path", schema: { type: "string", format: "uuid" } },
        { name: "day", in: "query", schema: { type: "string", format: "date" } },
      ],
      responses: {},
    });
    expect(unboundedInputStrings(doc)).toEqual([]);
  });

  // Zod の date-time は小数の秒の桁数に上限がない
  it("date-time の文字列には上限が要る", () => {
    const doc = docOf({
      parameters: [{ name: "at", in: "query", schema: { type: "string", format: "date-time" } }],
      responses: {},
    });
    expect(unboundedInputStrings(doc)).toEqual(["POST /items query at"]);
  });

  it("応答のスキーマは調べない", () => {
    const doc = docOf({
      responses: { 200: { content: { "application/json": { schema: { type: "string" } } } } },
    });
    expect(unboundedInputStrings(doc)).toEqual([]);
  });
});

describe("OpenAPI のドキュメント", () => {
  // 巨大な文字列を送られて、Workers の CPU とメモリを使い切らないようにする
  it("入力の文字列には、すべて上限（Zod の .max()）がある", async () => {
    expect(unboundedInputStrings(await fetchDocument())).toEqual([]);
  });

  // 入力の検証に失敗すると server.ts の defaultHook が 422 を返すので、ドキュメントにも載せる
  it("入力を検証する API には、すべて 422 の応答がある", async () => {
    const missing = operations(await fetchDocument())
      .filter(({ op }) => validates(op) && !("422" in op.responses))
      .map(({ name }) => name);
    expect(missing).toEqual([]);
  });

  it("入力を受け取らない API には、422 の応答がない", async () => {
    const unexpected = operations(await fetchDocument())
      .filter(({ op }) => !validates(op) && "422" in op.responses)
      .map(({ name }) => name);
    expect(unexpected).toEqual([]);
  });
});
