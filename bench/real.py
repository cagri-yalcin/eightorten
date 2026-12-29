"""Gives random texts to the real programs and to the tool.

python3 bench/real.py [--texts 20000] [--seed 1]

It needs root on Ubuntu 24.04 with gcc, go, rustc, java 21, dotnet 8, php, ruby, node, nginx, iptables, PostgreSQL 16
(running) and MySQL 8, whose client is called as `mysql $MYSQL`. Nothing is looked up in the DNS.
"""

import argparse
import collections
import concurrent.futures
import glob
import json
import os
import pathlib
import random
import shlex
import shutil
import subprocess
import sys
import time

HERE = pathlib.Path(__file__).parent / "run"
WORK = pathlib.Path("/tmp/eightorten")
SITE = pathlib.Path(__file__).parent.parent / "site" / "read.js"
CODE = f"""import {{ READERS, compare }} from "{SITE.resolve().as_uri()}"; import {{ readFileSync }} from "node:fs";
const out = Object.fromEntries(READERS.map((r) => [r.id, []]));
for (const t of readFileSync(0, "utf8").split("\\n").slice(0, -1)) for (const [a, rs] of compare(t)) for (const r of rs) out[r.id].push(a ?? "-");
console.log(JSON.stringify(out));"""
NGINX = f"""daemon off; pid {WORK}/pid; error_log {WORK}/err; events {{}}
http {{ access_log off; keepalive_requests 100000000; server {{ listen 127.0.0.1:8099; set_real_ip_from 127.9.9.9;
real_ip_header X-Real-IP; location / {{ return 200 "$binary_remote_addr"; }} }} }}"""


def number(r: random.Random) -> str:
    n = r.choice(
        [
            0,
            1,
            7,
            8,
            9,
            10,
            17,
            63,
            64,
            99,
            100,
            127,
            192,
            254,
            255,
            256,
            257,
            300,
            399,
            400,
            777,
            r.randrange(256),
            r.randrange(256),
        ]
    )
    if r.random() < 0.08:
        n = r.choice([65535, 65536, 2**24 - 1, 2**24, 2**32 - 1, 2**32, 2130706433, r.randrange(2**32), 2**64, 10**20])
    t = r.choice(
        [str(n)] * 5
        + [f"0{n}", f"0{n}", f"00{n}", f"0{n:o}", f"0{n:o}", f"0x{n:x}", f"0X{n:X}", f"0x0{n:x}", f"{n:x}", f"{n:03}"]
    )
    return (
        t
        if r.random() < 0.985
        else r.choice(["", "0x", "0", "00", "+1", "-1", " 1", "1 ", "x", "0b1", "1e1", "0o7", "0" * 18 + "1"])
    )


def text(r: random.Random) -> str:
    t = ".".join(number(r) for _ in range(r.choice([1, 2, 3, 4, 4, 4, 4, 4, 4, 5])))
    if r.random() < 0.12:
        t = r.choice(
            [
                t + ".",
                "." + t,
                t + " ",
                " " + t,
                t + " x",
                t + "a",
                t.replace(".", "..", 1),
                "0" * r.randrange(12) + t,
                "+" + t,
            ]
        )
    if r.random() < 0.05 and t:
        n = r.randrange(len(t))
        t = t[:n] + r.choice("0189.xaf +-") + t[n + r.randrange(2) :]
    return t


def run(command: list[str] | str, data: str, **more) -> list[list[str]]:
    done = subprocess.run(command, input=data, capture_output=True, text=True, **more)
    lines = done.stdout.split("\n")[:-1]
    if len(lines) != data.count("\n"):
        sys.exit(f"{command}: {len(lines)} lines for {data.count(chr(10))}\n{done.stderr[-800:]}")
    return [list(c) for c in zip(*(x.split("\t") for x in lines), strict=True)]


def build() -> None:
    WORK.mkdir(exist_ok=True)
    WORK.chmod(0o755)
    for c in (["gcc", "-O2", HERE / "c.c", "-o", WORK / "c"], ["rustc", "-O", HERE / "rs.rs", "-o", WORK / "rs"]):
        subprocess.run(c, check=True)
    subprocess.run(["go", "build", "-o", WORK / "go", HERE / "main.go"], check=True)
    subprocess.run(["javac", "-d", WORK, HERE / "Addresses.java"], check=True, capture_output=True)
    where = str(pathlib.Path(os.path.realpath(shutil.which("dotnet"))).parent)
    refs = [f"-r:{x}" for x in glob.glob(f"{where}/packs/Microsoft.NETCore.App.Ref/8*/ref/net8.0/*.dll")]
    (WORK / "using.cs").write_text("global using System;\n")
    csc = max(glob.glob(f"{where}/sdk/8*/Roslyn/bincore/csc.dll"))
    subprocess.run(
        ["dotnet", csc, "-nologo", "-nullable", f"-out:{WORK}/net.dll", *refs, WORK / "using.cs", HERE / "net.cs"],
        check=True,
    )
    version = os.path.basename(max(glob.glob(f"{where}/shared/Microsoft.NETCore.App/8*")))
    frame = {"runtimeOptions": {"tfm": "net8.0", "framework": {"name": "Microsoft.NETCore.App", "version": version}}}
    (WORK / "net.runtimeconfig.json").write_text(json.dumps(frame))
    (WORK / "hosts").write_text("")
    (WORK / "nginx.conf").write_text(NGINX)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--texts", type=int, default=20000)
    p.add_argument("--seed", type=int, default=1)
    a = p.parse_args()
    r = random.Random(a.seed)
    build()
    texts = list(dict.fromkeys(text(r) for _ in range(a.texts)))
    data = "".join(t + "\n" for t in texts)
    (WORK / "in").write_text(data)
    quiet = {**os.environ, "JAVA_TOOL_OPTIONS": "", "DOTNET_NOLOGO": "1"}
    web = subprocess.Popen(["nginx", "-c", WORK / "nginx.conf"], stderr=subprocess.DEVNULL)
    time.sleep(1)
    names = {}
    try:
        names["aton"], names["pton"], names["libc"] = run([WORK / "c"], data)
        names["node"], names["url"] = run(["node", HERE / "node.mjs"], data)
        (names["python"],) = run(["python3", HERE / "py.py"], data)
        names["ip2long"], names["filter"] = run(["php", HERE / "php.php"], data)
        (names["ruby"],) = run([os.environ.get("RUBY", "ruby"), HERE / "rb.rb"], data)
        (names["go"],) = run([WORK / "go"], data)
        (names["rust"],) = run([WORK / "rs"], data)
        java = ["java", f"-Djdk.net.hosts.file={WORK}/hosts", "-cp", WORK, "Addresses"]
        (names["java"],) = run(java, data, env=quiet)
        (names["net"],) = run(["dotnet", WORK / "net.dll"], data, env=quiet)
        (names["curl"],) = run(["python3", HERE / "curl.py"], data)
        (names["nginx"],) = run(["python3", HERE / "ngx.py", "8099"], data)
        (names["postgres"],) = sql(["su", "postgres", "-c", "psql -qAt"], "pg.sql")
        names["mysql"], names["mysql6"] = sql(
            ["mysql", *shlex.split(os.environ.get("MYSQL", "")), "--local-infile=1", "-N"], "my.sql"
        )
        some = texts[:25000]  # one start of the program for every text
        parts = [some[i :: os.cpu_count()] for i in range(os.cpu_count())]
        with concurrent.futures.ThreadPoolExecutor() as pool:
            ask = lambda x: run(["unshare", "-n", "sh", HERE / "ipt.sh"], "".join(t + "\n" for t in x))[0]  # noqa: E731
            said = {t: s for x, y in zip(parts, pool.map(ask, parts), strict=True) for t, s in zip(x, y, strict=True)}
        names["iptables"] = [said.get(t) for t in texts]
    finally:
        web.terminate()
    here = json.loads(
        subprocess.run(
            ["node", "--input-type=module", "-e", CODE], input=data, capture_output=True, text=True, check=True
        ).stdout
    )
    bad = 0
    for name in here:
        # nginx takes a list from this header, so a text with a space is not one text for it.
        # 127.9.9.9 is the sender itself: a text that means it looks as if it had been refused
        rows = [
            x
            for x in zip(texts, names[name], here[name], strict=True)
            if x[1] is not None and (name != "nginx" or " " not in x[0] and x[2] != "127.9.9.9")
        ]
        off = [x for x in rows if x[1] != x[2]]
        bad += len(off)
        print(
            f"{name:9}{len(rows) - len(off)} of {len(rows)} the same, {sum(x[1] != '-' for x in rows)} read as an address"
        )
        for t, real, tool in off[:6]:
            print(f"    {t!r}: really {real}, the tool {tool}")
    kinds = collections.Counter(len({here[n][i] for n in here} - {"-"}) for i in range(len(texts)))
    print(f"{len(texts)} texts; different addresses for one text: {dict(sorted(kinds.items()))}")
    sys.exit(bool(bad))


def sql(command: list[str], name: str) -> list[list[str]]:
    done = subprocess.run(command, input=(HERE / name).read_text(), capture_output=True, text=True)
    if done.returncode or not done.stdout:
        sys.exit(done.stderr)
    return [list(c) for c in zip(*(x.split("\t") for x in done.stdout.split("\n")[:-1]), strict=True)]


if __name__ == "__main__":
    main()
