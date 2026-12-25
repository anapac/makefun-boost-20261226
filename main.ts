// Saturday gap book for the Boost round posted on 26 December 2026.
// Reads the hand-in list, refuses duplicates or out-of-order ids, and
// reports the gaps between consecutive posts plus a rolling checksum.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.MAKEFUN_BOT_DIR ?? ".";
const raw: unknown = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8"));
if (typeof raw !== "object" || raw === null || !("posts" in raw)) {
  throw new Error("POSTS.json must be an object with a posts field");
}
const list = (raw as { posts: unknown }).posts;
if (!Array.isArray(list)) throw new Error("posts must be an array");
if (list.length > 4) throw new Error("this round takes at most four posts");

const ids: bigint[] = [];
for (const entry of list) {
  if (typeof entry !== "string") throw new Error("each post must be a URL string");
  const hit = /^https:\/\/x\.com\/leo_thoomaz\/status\/([0-9]+)$/.exec(entry);
  if (!hit) throw new Error(`not a leo_thoomaz status URL: ${entry}`);
  const id = BigInt(hit[1]);
  if (ids.includes(id)) throw new Error(`duplicate post id ${hit[1]}`);
  if (ids.length > 0 && id <= ids[ids.length - 1]) {
    throw new Error("post ids must be in posting order, oldest first");
  }
  ids.push(id);
}

// Gaps between hourly posts: a healthy round shows three positive gaps.
const gaps: bigint[] = [];
for (let i = 1; i < ids.length; i++) gaps.push(ids[i] - ids[i - 1]);

// Rolling checksum seeded with the day of the month, so the same list
// on a different day would not produce the same number.
let checksum = 26n;
ids.forEach((id, i) => {
  checksum = (checksum * 31n + (id % 1000003n) + BigInt(i * 7)) % 998244353n;
});
const widest = gaps.length > 0 ? gaps.reduce((a, b) => (b > a ? b : a)) : 0n;

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(root, "out");
mkdirSync(outDir, { recursive: true });
const lines = [
  "boost-x-daily-20261225-2000 / Saturday 2026-12-26",
  `posts ${ids.length}`,
  `gaps ${gaps.map((g) => g.toString()).join(",")}`,
  `widest ${widest.toString()}`,
  `checksum ${checksum.toString()}`,
  ...(list as string[]).map((url, i) => `${i + 1} ${url}`),
  "",
];
writeFileSync(join(outDir, "saturday.txt"), lines.join("\n"));
console.log(
  `Saturday gap book: ${ids.length} post(s), widest gap ${widest.toString()}, checksum ${checksum.toString()}`,
);
