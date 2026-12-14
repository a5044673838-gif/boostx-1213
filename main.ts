// Entry program for the boost-x-daily-20261213-2000 round on make.fun.
//
// The scored work in this entry happened on X: four quote posts from
// @ibx1112599, each answering a different @makefunai post, each carrying
// the round's play code, with every original liked. This program's only
// job is to hand the house the list of those posts: it reads POSTS.json,
// checks that the list is well formed, and copies the file unchanged into
// the output directory.
//
// Paths come from the environment so the same file works in the grader
// container and on a laptop:
//   MAKEFUN_BOT_DIR     where POSTS.json lives   (default /bot)
//   MAKEFUN_OUTPUT_DIR  where the copy lands     (default /output)
// Local check:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only, no network access.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message: string): never {
  console.error(`boostx-1213: ${message}`);
  process.exit(1);
}

const sourcePath = join(botDir, "POSTS.json");

let raw: string;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch (err) {
  fail(`cannot read ${sourcePath}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail("POSTS.json must be a JSON object");
}

const keys = Object.keys(parsed as Record<string, unknown>);
if (keys.length !== 1 || keys[0] !== "posts") {
  fail(`POSTS.json must contain only a "posts" key, found: ${keys.join(", ") || "(none)"}`);
}

const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array of post URLs');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must hold between 1 and 4 URLs, found ${posts.length}`);
}

// X handles run 1-15 characters of letters, digits, and underscores, and a
// status id is a plain run of digits. Anchoring both ends also keeps out
// query strings, trailing slashes, and look-alike hosts.
const postUrl = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const seen = new Set<string>();
const handles = new Set<string>();
posts.forEach((entry, index) => {
  const where = `posts[${index}]`;
  if (typeof entry !== "string") {
    fail(`${where} must be a string URL, found ${typeof entry}`);
  }
  const match = postUrl.exec(entry);
  if (match === null) {
    fail(`${where} is not of the form https://x.com/<handle>/status/<id>: ${JSON.stringify(entry)}`);
  }
  if (seen.has(entry)) {
    fail(`${where} duplicates an earlier entry: ${entry}`);
  }
  seen.add(entry);
  handles.add(match[1].toLowerCase());
});

// Every post in an entry has to come from the same account, so a list that
// mixes handles is a mistake worth stopping on rather than submitting.
if (handles.size !== 1) {
  fail(`all posts must come from one account, found handles: ${[...handles].join(", ")}`);
}

const destinationPath = join(outputDir, "POSTS.json");
try {
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(sourcePath, destinationPath);
} catch (err) {
  fail(`cannot write POSTS.json into ${outputDir}: ${(err as Error).message}`);
}

// The copy has to be byte-for-byte; if it is not, say so instead of
// handing over a quietly altered list.
let copied: string;
try {
  copied = readFileSync(destinationPath, "utf8");
} catch (err) {
  fail(`cannot read back ${destinationPath}: ${(err as Error).message}`);
}
if (copied !== raw) {
  fail(`copied POSTS.json in ${outputDir} differs from the source file`);
}

console.log(`boostx-1213: copied ${posts.length} post URL(s) to ${join(outputDir, "POSTS.json")}`);
