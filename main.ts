// Boost X Dec 11 entry helper: validates POSTS.json shape offline.
// Reads POSTS.json beside this file if present, else uses an empty list.
// Prints a deterministic summary; no network, Node stdlib only.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type PostList = { posts: string[] };

const here = dirname(fileURLToPath(import.meta.url));
const postsPath = join(here, "POSTS.json");

function loadPosts(): string[] {
  if (!existsSync(postsPath)) return [];
  const raw = readFileSync(postsPath, "utf8");
  const data = JSON.parse(raw) as PostList;
  if (!Array.isArray(data.posts)) throw new Error("POSTS.json: posts must be an array");
  return data.posts;
}

function normalise(url: string): string {
  const u = new URL(url.trim());
  if (u.hostname === "twitter.com" || u.hostname === "www.twitter.com") u.hostname = "x.com";
  u.search = "";
  u.hash = "";
  return u.toString().replace(/\/$/, "");
}

function isStatusUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.hostname === "x.com" || u.hostname === "twitter.com") &&
      /^\/[^/]+\/status\/\d+$/.test(u.pathname);
  } catch { return false; }
}

// Dedupe after normalising host/trailing slash so twitter.com and x.com
// spellings of the same status count once.
const seen = new Set<string>();
const accepted: string[] = [];
const rejected: string[] = [];
for (const p of loadPosts()) {
  if (!isStatusUrl(p)) { rejected.push(p); continue; }
  const n = normalise(p);
  if (seen.has(n)) continue;
  seen.add(n);
  accepted.push(n);
}
if (accepted.length > 4) throw new Error("at most 4 posts allowed");

// Deterministic output: same POSTS.json always prints byte-identical JSON.
console.log(JSON.stringify({
  edition: "boost-x-daily-20261211-2000",
  accepted: accepted.length,
  rejected: rejected.length,
  posts: accepted,
}, null, 2));
