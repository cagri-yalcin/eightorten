#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { compare, kind } from "../site/read.js";

const HELP = `eightorten ADDRESS ...          which program reads it as which address?
eightorten --in FILE ...        find addresses in files that programs read differently

  eightorten 010.0.0.1
  eightorten --in /etc/nginx allowlist.txt

Files and folders are only read, and no address is contacted. - is the standard input.

  --in     the names are files and folders, not addresses
  --json   print the result as JSON
  --help   show this

Exit code: 0 everybody who reads it means the same address, 1 not everybody, 2 could not run`;

const stop = (why) => { console.error(`eightorten: ${why}`); process.exit(2); };
let o;
try { o = parseArgs({ allowPositionals: true, options: { in: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean" } } }); } catch (e) { stop(e.message); }
if (o.values.help) { console.log(HELP); process.exit(0); }
if (!o.positionals.length) stop("name an address, or files after --in, see --help");

const addresses = (text) => compare(text).filter(([a]) => a !== null);
/** Four parts, of which one begins with a zero. */
const FOUR = /(?<![\w.-])(?:0x[0-9a-f]+|\d{1,10})(?:\.(?:0x[0-9a-f]+|\d{1,10})){3}(?![\w-]|\.\w)/gi;
function* files(path) {
  if (path !== "-" && statSync(path).isDirectory()) { for (const e of readdirSync(path, { withFileTypes: true })) if (e.isFile() || (e.isDirectory() && !["node_modules", ".git"].includes(e.name))) yield* files(join(path, e.name)); } else yield path;
}
let found = [];
if (o.values.in) {
  try {
    for (const f of o.positionals.flatMap((p) => [...files(p)])) {
      const text = readFileSync(f === "-" ? 0 : f, "latin1");
      if (text.includes("\0")) continue;
      text.split("\n").forEach((line, i) => { for (const [t] of line.matchAll(FOUR)) if (/(^|\.)0./.test(t) && addresses(t).length > 1) found.push({ at: `${f}:${i + 1}`, text: t, groups: compare(t) }); });
    }
  } catch (e) { stop(e.message); }
} else found = o.positionals.map((text) => ({ text, groups: compare(text) }));

if (o.values.json) console.log(JSON.stringify(found.map(({ groups, ...f }) => ({ ...f, read: groups.map(([address, r]) => ({ address, by: r.map((x) => x.id) })) })), null, 2));
else {
  for (const f of found) {
    console.log(`${f.at ? `${f.at}  ` : ""}${f.text}`);
    for (const [a, r] of f.groups) if (a !== null || !f.at) console.log(`  ${(a ?? "not an address").padEnd(16)}${(a === null ? "" : kind(a)).padEnd(32)}${r.map((x) => x.id).join(", ")}`);
    console.log("");
  }
  if (o.values.in) console.log(found.length ? `${found.length} ${found.length === 1 ? "address is" : "addresses are"} read differently.` : "No address that is read differently.");
}
process.exitCode = (o.values.in ? found.length : found.some((f) => addresses(f.text).length > 1)) ? 1 : 0;
