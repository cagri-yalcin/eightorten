import ipaddress
import sys

for t in sys.stdin.read().split("\n")[:-1]:
    try:
        print(ipaddress.IPv4Address(t))
    except ValueError:
        print("-")
