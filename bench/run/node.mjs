import { readFileSync } from "node:fs";
import { isIPv4 } from "node:net";
const url = (t) => { try { const h = new URL(`http://${t}/`).hostname; return isIPv4(h) ? h : "-"; } catch { return "-"; } };
for (const t of readFileSync(0, "utf8").split("\n").slice(0, -1)) console.log(`${isIPv4(t) ? t : "-"}\t${url(t)}`);
