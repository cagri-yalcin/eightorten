"""nginx, asked over its real_ip module: the header is read by the function that also reads allow and deny."""

import http.client
import sys

c = http.client.HTTPConnection("127.0.0.1", int(sys.argv[1]), source_address=("127.9.9.9", 0))
for t in sys.stdin.read().split("\n")[:-1]:
    c.request("GET", "/", headers={"X-Real-IP": t})
    raw = c.getresponse().read()
    said = ".".join(str(b) for b in raw)
    print("-" if said == "127.9.9.9" else said)
