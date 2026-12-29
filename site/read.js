/** How different programs read the text of an IPv4 address. Every reader gives four numbers as text, or null. */

const show = (n) => (n === null ? null : [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."));

/** One part the old way: 0x is hexadecimal, a leading zero is octal. */
const old = (t) => (/^0x[0-9a-f]+$/i.test(t) ? parseInt(t, 16) : /^0[0-7]*$/.test(t) ? parseInt(t, 8) : /^[1-9]\d*$/.test(t) ? Number(t) : null);

/** One to four parts. The last one fills all the places that are left. */
function fill(parts) {
  if (parts.length > 4 || parts.some((p) => p === null)) return null;
  const last = parts.at(-1), first = parts.slice(0, -1);
  if (first.some((p) => p > 255) || last >= 256 ** (5 - parts.length)) return null;
  return first.reduce((sum, p, i) => sum + p * 256 ** (3 - i), last);
}
const aton = (t) => fill(t.split(".").map(old));
const strict = (t) => (/^(?:(?:0|[1-9]\d{0,2})(?:\.(?!$)|$)){4}$/.test(t) ? fill(t.split(".").map(Number)) : null);

function url(t) {
  const parts = t.toLowerCase().split(".");
  if (parts.length > 1 && parts.at(-1) === "") parts.pop();
  return fill(parts.map((p) => (p === "0x" ? 0 : old(p))));
}
const java = (t) => (t.length <= 15 && /^\d+(\.\d+){0,3}$/.test(t) ? fill(t.split(".").map(Number)) : null);

/** Dots only move on to the next number, so a missing one is 0. */
function nginx(t) {
  if (!/^[\d.]*$/.test(t)) return null;
  const parts = t.split(".").map(Number);
  return parts.length === 4 && parts.every((p) => p < 256) ? fill(parts) : null;
}
function postgres(t) {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)\.?$/.exec(t);
  const parts = m?.slice(1).map(Number);
  return parts?.every((p) => p < 256) ? fill(parts) : null;
}
function mysql(t) {
  if (!/^[\d.]*\d$/.test(t)) return null;
  const parts = t.split(".").map(Number);
  if (parts.length > 4 || parts.some((p) => p > 255)) return null;
  if (parts.length === 2 || parts.length === 3) parts.splice(-1, 0, ...Array(4 - parts.length).fill(0));
  return parts.reduce((sum, p) => sum * 256 + p, 0);
}
function mysql6(t) {
  const parts = t.split(".");
  return t.length <= 15 && parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && p < 256) ? fill(parts.map(Number)) : null;
}
/** iptables takes one to four parts and puts zeros behind them. If that fails, it asks the system. */
function iptables(text) {
  const t = text.trimStart();
  const parts = t.slice(0, 19).split(".");
  const four = parts.slice(0, 3).concat(parts.length > 3 ? parts.slice(3).join(".") : []).map((p) => old(p.replace(/^[ \t\v\f\r]*\+?/, "")));
  if (four.every((p) => p !== null && p < 256)) return fill([...four, 0, 0, 0].slice(0, 4));
  return aton(t);
}

export const READERS = [
  { id: "libc", name: "ping, ssh and most programs on Linux", how: "getaddrinfo", read: aton },
  { id: "aton", name: "C, the old function", how: "inet_aton", read: (t) => aton(t.replace(/^([^ \t\v\f\r]+)[ \t\v\f\r].*$/, "$1")) },
  { id: "url", name: "browsers, and fetch in Node.js", how: "new URL", read: url },
  { id: "curl", name: "curl", how: "curl_url", read: aton },
  { id: "net", name: ".NET", how: "IPAddress.TryParse", read: aton },
  { id: "iptables", name: "iptables", how: "-s", read: iptables },
  { id: "java", name: "Java", how: "InetAddress.getByName", read: java },
  { id: "nginx", name: "nginx", how: "allow, deny, real_ip", read: nginx },
  { id: "postgres", name: "PostgreSQL", how: "inet", read: postgres },
  { id: "mysql", name: "MySQL", how: "INET_ATON", read: mysql },
  { id: "mysql6", name: "MySQL, the newer function", how: "INET6_ATON", read: mysql6 },
  { id: "pton", name: "C, the newer function", how: "inet_pton", read: strict },
  { id: "node", name: "Node.js", how: "net.isIP", read: strict },
  { id: "python", name: "Python", how: "ipaddress", read: strict },
  { id: "ip2long", name: "PHP", how: "ip2long", read: strict },
  { id: "filter", name: "PHP, the filter", how: "filter_var", read: strict },
  { id: "ruby", name: "Ruby", how: "IPAddr", read: strict },
  { id: "go", name: "Go", how: "net.ParseIP", read: strict },
  { id: "rust", name: "Rust", how: "Ipv4Addr", read: strict },
];

/** [address or null, readers], those that agree together, the largest group first and null last. */
export function compare(text) {
  const groups = new Map();
  for (const r of READERS) { const a = show(r.read(text)); groups.set(a, [...(groups.get(a) ?? []), r]); }
  return [...groups].sort((x, y) => (x[0] === null) - (y[0] === null) || y[1].length - x[1].length);
}

const NETS = [["127.0.0.0", 8, "this machine"], ["10.0.0.0", 8, "private network"], ["172.16.0.0", 12, "private network"], ["192.168.0.0", 16, "private network"], ["169.254.0.0", 16, "link-local, also cloud metadata"], ["100.64.0.0", 10, "shared by providers"], ["0.0.0.0", 8, "this network"], ["224.0.0.0", 3, "multicast or reserved"]];
/** What kind of address it is. */
export function kind(address) {
  const n = strict(address), hit = NETS.find(([net, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(strict(net) / 2 ** (32 - bits)));
  return hit ? hit[2] : "public address";
}
