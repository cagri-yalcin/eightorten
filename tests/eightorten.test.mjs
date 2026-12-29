import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { READERS, compare, kind } from "../site/read.js";

/** What some readers say, in this order. */
const ASKED = ["libc", "url", "iptables", "java", "nginx", "postgres", "mysql", "python"];
const says = (text) => { const by = new Map(compare(text).flatMap(([a, rs]) => rs.map((r) => [r.id, a]))); return ASKED.map((id) => by.get(id)); };
const no = null;

test("measured on the real programs", () => {
  for (const [text, ...want] of [
    ["10.0.0.1", ...Array(8).fill("10.0.0.1")],
    ["010.0.0.1", "8.0.0.1", "8.0.0.1", "8.0.0.1", "10.0.0.1", "10.0.0.1", "10.0.0.1", "10.0.0.1", no],
    ["08.8.8.8", no, no, no, "8.8.8.8", "8.8.8.8", "8.8.8.8", "8.8.8.8", no],
    ["10.1", "10.0.0.1", "10.0.0.1", "10.1.0.0", "10.0.0.1", no, no, "10.0.0.1", no],
    ["1.2.3", "1.2.0.3", "1.2.0.3", "1.2.3.0", "1.2.0.3", no, no, "1.2.0.3", no],
    ["2130706433", "127.0.0.1", "127.0.0.1", "127.0.0.1", "127.0.0.1", no, no, no, no],
    ["0x7f.1", "127.0.0.1", "127.0.0.1", "127.1.0.0", no, no, no, no, no],
    ["017", "0.0.0.15", "0.0.0.15", "15.0.0.0", "0.0.0.17", no, no, "0.0.0.17", no],
    ["1.65535", "1.0.255.255", "1.0.255.255", "1.0.255.255", "1.0.255.255", no, no, no, no],
    ["1.2.3.4.", no, "1.2.3.4", no, no, no, "1.2.3.4", no, no],
    ["1.2.3.", no, "1.2.0.3", no, no, "1.2.3.0", no, no, no],
    ["1...2", no, no, no, no, "1.0.0.2", no, "1.0.0.2", no],
    ["0x", no, "0.0.0.0", no, no, no, no, no, no],
    ["256.1.1.1", ...Array(8).fill(no)],
    ["1.2.3.4.5", ...Array(8).fill(no)],
    ["4294967296", ...Array(8).fill(no)],
  ]) assert.deepEqual(says(text), want, text);
});

test("the groups hold every reader once, and the refusals come last", () => {
  const groups = compare("010.0.0.1");
  assert.equal(groups.flatMap(([, r]) => r).length, READERS.length);
  assert.equal(groups.at(-1)[0], null);
});

test("kinds of addresses", () => {
  for (const [a, k] of [["127.9.9.9", "this machine"], ["172.31.255.255", "private network"], ["172.32.0.0", "public address"], ["8.8.8.8", "public address"], ["239.1.1.1", "multicast or reserved"], ["100.127.0.1", "shared by providers"]]) assert.equal(kind(a), k, a);
});

test("the command line", () => {
  const cli = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("../bin/eightorten.mjs", import.meta.url)), ...a], { encoding: "utf8" });
  assert.equal(cli("10.0.0.1").status, 0);
  assert.equal(cli("010.0.0.1").status, 1);
  assert.equal(JSON.parse(cli("--json", "010.0.0.1").stdout)[0].read[1].address, "10.0.0.1");
  const dir = mkdtempSync(join(tmpdir(), "et-"));
  writeFileSync(join(dir, "list"), "allow 10.0.0.1;\nallow 192.168.010.001;\nversion 1.02.3 and 001.002.003.004\nx-010.0.0.1 010.0.0.1.example\n");
  const r = cli("--in", dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /list:2 {2}192\.168\.010\.001/);
  assert.match(r.stdout, /1 address is/);
  for (const bad of [[], ["--no"], ["--in", "/no/such"]]) assert.equal(cli(...bad).status, 2, bad.join());
});
