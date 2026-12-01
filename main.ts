// Monday Excuse Line — entry writer for make.fun
// (competition u-kiencx-the-monday-excuse-line-14aa6357)
//
// Reads the one-line excuse from entry.txt next to this script, validates
// it against the competition gate, and copies it byte-for-byte into the
// output directory for the scorer.
//
// Gate, from the kit rules: the output must be UTF-8 text, between 1 and
// 160 characters, not only whitespace, and exactly one line. The output
// file holds the bare line with no trailing newline (89 bytes here).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE_MAX_CHARS = 160;
const BOM = "\uFEFF";

function abort(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function loadLine(sourcePath: string): string {
  const bytes = readFileSync(sourcePath);
  let text = bytes.toString("utf8");
  if (text.startsWith(BOM)) {
    text = text.slice(BOM.length);
  }
  // Strip one trailing newline (LF or CRLF); anything else stays as-is
  // so the gate checks below can reject it.
  return text.replace(/\r?\n$/, "");
}

function checkGate(line: string): number {
  if (line.includes("\n") || line.includes("\r")) {
    abort("entry must be exactly one line");
  }
  const chars = [...line].length; // Unicode code points, not UTF-16 units
  if (chars < 1) {
    abort("entry is empty");
  }
  if (chars > GATE_MAX_CHARS) {
    abort(`entry is ${chars} characters, over the ${GATE_MAX_CHARS}-char limit`);
  }
  if (line.trim().length === 0) {
    abort("entry must not be only whitespace");
  }
  return chars;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const here = dirname(fileURLToPath(import.meta.url));
  const line = loadLine(join(here, "entry.txt"));
  const chars = checkGate(line);

  const payload = Buffer.from(line, "utf8");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, payload);

  // Read back and prove the bytes survived intact.
  const roundTrip = readFileSync(outPath);
  if (!roundTrip.equals(payload)) {
    abort("output did not round-trip byte-identically");
  }
  console.log(`wrote ${chars} characters (${payload.length} bytes) to ${outPath}`);
}

main();
