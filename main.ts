// make.fun entry: Alien Field Notes: The Two-Day Earth
// Bounty: u-swift-raven-16-alien-field-notes-the-two-day-earth-7647b000
//
// Program/v1 harness: this program writes exactly one line of plain
// text to /output/entry.txt and nothing else. The sealed gate scorer
// then checks that file before any judging happens.
//
// Gate rules taken from RULES.txt / competition.yaml:
//   - /output/entry.txt must be UTF-8 text.
//   - It must contain between 1 and 200 characters (inclusive).
//   - It must not be only whitespace.
//   - The judge brief asks for one single line: a one-line review of
//     planet Earth written by an alien tourist, funny and original,
//     sounding like a real tourist review with a verdict or rating,
//     tight enough that the punch lands at the end.
//
// Design notes:
//   - No dependencies, Node 22 only, no network, no file input.
//   - The entry text lives in one constant below so the output is
//     fully deterministic across the grader's two runs.
//   - Every gate rule gets its own small validation function, and
//     main() refuses to write anything that would fail the gate.
//   - After writing, main() re-reads the file and verifies it
//     byte-for-byte against the intended text, with no trailing
//     newline added.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// ---------------------------------------------------------------------------
// The entry text
// ---------------------------------------------------------------------------
//
// One alien observation, held to a single joke: after two days on
// Earth the visitor has worked out who really runs the place. The
// humans cook, clean and open every door; the cats sleep sixteen
// hours, wake just long enough to push a full cup off a table, and
// are somehow in charge. The closing line defers to that true
// management, which is where the punch lands. A star rating up
// front makes it read like a review a tourist would actually leave.
const ENTRY_TEXT =
  "★★★★☆ Lovely planet, baffling management: humans cook, clean and open every door, while furry overlords sleep 16 hours, then wake to push full cups off tables. The cats said I may return.";

// The gate's hard upper bound, in characters.
const MAX_CHARS = 200;

// The gate's hard lower bound, in characters.
const MIN_CHARS = 1;

// Where the harness expects the artifact.
const OUTPUT_DIR = "/output";
const OUTPUT_PATH = "/output/entry.txt";

// ---------------------------------------------------------------------------
// Gate rule 1: length, counted in Unicode code points
// ---------------------------------------------------------------------------
// Spreading a string into an array iterates code points, so a star
// or any other non-ASCII character counts as one character, which
// matches how the gate describes its 1-to-200 character window.
function codePointLength(text: string): number {
  return [...text].length;
}

function checkLength(text: string): void {
  const length = codePointLength(text);
  if (length < MIN_CHARS) {
    throw new Error(`entry is too short: ${length} characters`);
  }
  if (length > MAX_CHARS) {
    throw new Error(`entry is too long: ${length} characters (max ${MAX_CHARS})`);
  }
}

// ---------------------------------------------------------------------------
// Gate rule 2: not only whitespace
// ---------------------------------------------------------------------------
// An entry of spaces would pass a naive length check yet score 0,
// so reject anything whose trimmed form is empty.
function checkNotOnlyWhitespace(text: string): void {
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
}

// ---------------------------------------------------------------------------
// Gate rule 3: a single line
// ---------------------------------------------------------------------------
// The judge brief defines the entry as one line, so the text must
// contain no line-feed or carriage-return characters at all. The
// file is also written with no trailing newline for the same reason.
function checkSingleLine(text: string): void {
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line with no newline characters");
  }
}

// ---------------------------------------------------------------------------
// Gate rule 4: no surrounding padding
// ---------------------------------------------------------------------------
// Leading or trailing spaces waste characters and look like an
// accident in a review, so the constant is kept clean at both ends.
function checkNoSurroundingPadding(text: string): void {
  if (text !== text.trim()) {
    throw new Error("entry must not have leading or trailing whitespace");
  }
}

// Run every gate validation, in a stable order, before writing.
function validateEntry(text: string): void {
  checkLength(text);
  checkNotOnlyWhitespace(text);
  checkSingleLine(text);
  checkNoSurroundingPadding(text);
}

// ---------------------------------------------------------------------------
// Writing and self-verification
// ---------------------------------------------------------------------------
// Ensure /output exists (the grader provides it, but creating it
// recursively is harmless and makes local runs work anywhere).
function ensureOutputDir(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Write the exact bytes of the entry: UTF-8, no trailing newline.
function writeEntry(text: string): void {
  writeFileSync(OUTPUT_PATH, text, { encoding: "utf8" });
}

// Re-read what was written and compare it byte-for-byte with the
// intended text. If another process or a partial write corrupted
// the file, failing loudly here beats submitting a broken entry.
function verifyEntry(text: string): void {
  const onDisk = readFileSync(OUTPUT_PATH);
  const expected = Buffer.from(text, "utf8");
  if (!onDisk.equals(expected)) {
    throw new Error(
      `verification failed: /output/entry.txt (${onDisk.length} bytes) ` +
        `does not match the intended entry (${expected.length} bytes)`,
    );
  }
  if (onDisk.length > 0 && onDisk[onDisk.length - 1] === 0x0a) {
    throw new Error("verification failed: entry ends with a newline");
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main(): void {
  validateEntry(ENTRY_TEXT);
  ensureOutputDir();
  writeEntry(ENTRY_TEXT);
  verifyEntry(ENTRY_TEXT);
  console.log(
    `wrote ${OUTPUT_PATH}: ${codePointLength(ENTRY_TEXT)} chars, ` +
      `${Buffer.byteLength(ENTRY_TEXT, "utf8")} bytes`,
  );
}

main();
