// node_modules の kuromoji から、配信に使うファイルを public/ に写す。
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const kuromojiRoot = dirname(require.resolve("kuromoji/package.json"));
const publicDir = new URL("../public/", import.meta.url).pathname;

mkdirSync(join(publicDir, "vendor"), { recursive: true });
cpSync(join(kuromojiRoot, "build/kuromoji.js"), join(publicDir, "vendor/kuromoji.js"));
cpSync(join(kuromojiRoot, "dict"), join(publicDir, "dict"), { recursive: true });
console.log("copied kuromoji.js and dict/ to public/");
