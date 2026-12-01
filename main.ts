// The Monday Excuse Line — entry writer.
// Reads the one-line excuse from entry.txt next to this file, checks it
// against the competition gate, then copies it byte-for-byte into the
// output directory so the scorer can read it.
//
// Gate (from the kit rules): the output must be UTF-8 text, 1 to 160
// characters long, not only whitespace, and a single line — nothing else.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 160;
const UTF8_BOM = "\uFEFF";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main(): void {
  // Where does the output go? The harness sets MAKEFUN_OUTPUT_DIR;
  // fall back to /output so a plain `node main.ts` still works.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const here = dirname(fileURLToPath(import.meta.url));

  // The excuse lives in entry.txt beside this script. Read raw bytes so
  // the round-trip check below compares bytes, not re-decoded strings.
  const sourcePath = join(here, "entry.txt");
  const rawBytes = readFileSync(sourcePath);
  let raw = rawBytes.toString("utf8");

  // Tolerate a UTF-8 BOM or CRLF line ending in the source file, but
  // never let either leak into the submitted line.
  if (raw.startsWith(UTF8_BOM)) raw = raw.slice(UTF8_BOM.length);
  const line = raw.replace(/\r?\n$/, "");

  // Gate checks.
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be exactly one line");
  }
  const length = [...line].length; // count Unicode code points, not UTF-16 units
  if (length < 1) {
    fail("entry is empty");
  }
  if (length > MAX_CHARS) {
    fail(`entry is ${length} characters, over the 160-character limit`);
  }
  if (line.trim().length === 0) {
    fail("entry must not be only whitespace");
  }

  // Write it out and read it back to prove the bytes survived intact.
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  const outBytes = Buffer.from(line, "utf8");
  writeFileSync(outPath, outBytes);
  const roundTrip = readFileSync(outPath);
  if (!roundTrip.equals(outBytes)) {
    fail("output did not round-trip byte-identically");
  }

  console.log(
    `wrote ${length} characters (${outBytes.length} bytes) to ${outPath}`,
  );
}

main();
