import { compare, kind } from "./read.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

function go() {
  const text = $("text").value, groups = compare(text), read = groups.filter(([a]) => a !== null);
  $("answer").textContent = !text ? "Type an address." : !read.length ? "Nobody reads this as an address." : read.length > 1 ? `One text, ${["", "", "two", "three", "four"][read.length] ?? read.length} addresses.` : groups.length > 1 ? "One address, but not for everybody." : "All of them agree.";
  $("found").replaceChildren(...(text ? groups : []).map(([address, readers]) =>
    el("li", { className: address === null ? "none" : "" },
      el("div", { className: "head" }, el("strong", { textContent: address ?? "not an address" }), ...(address === null ? [] : [el("span", { textContent: kind(address) })])),
      el("ul", {}, ...readers.map((r) => el("li", {}, r.name, " ", el("code", { textContent: r.how })))))));
}
$("text").addEventListener("input", go);
$("ask").addEventListener("submit", (e) => e.preventDefault());
$("more").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") { $("text").value = e.target.textContent; go(); } });
$("text").value = "010.0.0.1";
go();
