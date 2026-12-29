"""The URL reader of libcurl, which curl uses before it connects."""

import ctypes
import ctypes.util
import re
import sys

curl = ctypes.CDLL(ctypes.util.find_library("curl"))
curl.curl_url.restype = ctypes.c_void_p
curl.curl_url_set.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
curl.curl_url_get.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(ctypes.c_char_p), ctypes.c_uint]
HOST, URL = 5, 0
for t in sys.stdin.read().split("\n")[:-1]:
    u, out = curl.curl_url(), ctypes.c_char_p()
    bad = curl.curl_url_set(u, URL, f"http://{t}/".encode(), 0) or curl.curl_url_get(u, HOST, ctypes.byref(out), 0)
    host = "" if bad else out.value.decode()
    m = re.fullmatch(r"(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}", host)
    print(host if m and all(int(x) < 256 for x in host.split(".")) else "-")
