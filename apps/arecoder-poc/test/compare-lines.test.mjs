import { test } from "node:test";
import assert from "node:assert/strict";
import {
  recordingFileName,
  logFileName,
  headerLine,
  resultLine,
  webSpeechLine,
  whisperChunkLines,
} from "../public/compare/lines.mjs";

const date = new Date("2026-12-07T05:30:12.345Z");

test("録音のファイル名は mimeType の ; 以降を除いた型で拡張子を決める", () => {
  assert.equal(recordingFileName("audio/webm;codecs=opus", date), "arecoder-recording-2026-12-07T05-30-12-345Z.webm");
  assert.equal(recordingFileName("audio/ogg", date), "arecoder-recording-2026-12-07T05-30-12-345Z.ogg");
  assert.equal(recordingFileName("audio/mp4", date), "arecoder-recording-2026-12-07T05-30-12-345Z.m4a");
  assert.equal(recordingFileName("audio/x-unknown", date), "arecoder-recording-2026-12-07T05-30-12-345Z.bin");
});

test("ログのファイル名に方式の名前と日時を入れる", () => {
  assert.equal(logFileName("whisper", date), "arecoder-compare-whisper-2026-12-07T05-30-12-345Z.txt");
});

test("ヘッダーの行に方式ごとの設定を続ける", () => {
  assert.equal(
    headerLine({ method: "whisper", audioName: "recording", duration: 61.2, startedAt: date, settings: { model: "onnx-community/whisper-base", device: "webgpu" } }),
    "# method=whisper audio=recording duration=61.200 started=2026-12-07T05:30:12.345Z model=onnx-community/whisper-base device=webgpu",
  );
  assert.equal(
    headerLine({ method: "web-speech-default", audioName: "a.webm", duration: 1, startedAt: date }),
    "# method=web-speech-default audio=a.webm duration=1.000 started=2026-12-07T05:30:12.345Z",
  );
});

test("結果の行はトークンを 表層形/品詞 で並べ、event と error には付けない", () => {
  const tokens = [{ surface_form: "あっ", pos: "感動詞" }, { surface_form: "そう", pos: "副詞" }];
  assert.equal(webSpeechLine(1.5, "final", "あっそう", tokens), "+1.500 [final] あっそう | あっ/感動詞 そう/副詞");
  assert.equal(webSpeechLine(2, "final", "", []), "+2.000 [final]  | ");
  assert.equal(webSpeechLine(0.1, "event", "start"), "+0.100 [event] start");
  assert.equal(resultLine("+0.000", "error", "error: boom"), "+0.000 [error] error: boom");
});

test("Whisper の chunks を 1 つにつき 1 行にする", () => {
  const tokenize = (text) => (text ? [{ surface_form: text, pos: "名詞" }] : []);
  assert.deepEqual(
    whisperChunkLines([{ timestamp: [0, 2.5], text: "あ" }, { timestamp: [2.5, null], text: "い" }], tokenize),
    ["+0.000〜+2.500 [chunk] あ | あ/名詞", "+2.500 [chunk] い | い/名詞"],
  );
});
