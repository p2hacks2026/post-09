import { formatTime, formatChunkTime } from "./time.mjs";

const EXTENSIONS = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
};

export function fileStamp(date) {
  return date.toISOString().replace(/[:.]/g, "-");
}

export function recordingFileName(mimeType, date) {
  const type = (mimeType ?? "").split(";")[0].trim();
  return `arecoder-recording-${fileStamp(date)}.${EXTENSIONS[type] ?? "bin"}`;
}

export function logFileName(method, date) {
  return `arecoder-compare-${method}-${fileStamp(date)}.txt`;
}

export function headerLine({ method, audioName, duration, startedAt, settings = {} }) {
  const parts = [
    `method=${method}`,
    `audio=${audioName}`,
    `duration=${duration.toFixed(3)}`,
    `started=${startedAt.toISOString()}`,
    ...Object.entries(settings).map(([key, value]) => `${key}=${value}`),
  ];
  return `# ${parts.join(" ")}`;
}

export function formatTokens(tokens) {
  return tokens.map((t) => `${t.surface_form}/${t.pos}`).join(" ");
}

// tokens を渡さない行（event、error）には「| トークン」を付けない
export function resultLine(time, kind, text, tokens) {
  const head = `${time} [${kind}] ${text}`;
  return tokens ? `${head} | ${formatTokens(tokens)}` : head;
}

export function webSpeechLine(seconds, kind, text, tokens) {
  return resultLine(formatTime(seconds), kind, text, tokens);
}

export function whisperChunkLines(chunks, tokenize) {
  return chunks.map((chunk) => resultLine(formatChunkTime(chunk.timestamp), "chunk", chunk.text, tokenize(chunk.text)));
}
