# EightOrTen

[![tests](https://github.com/cagri-yalcin/eightorten/actions/workflows/tests.yml/badge.svg)](https://github.com/cagri-yalcin/eightorten/actions/workflows/tests.yml)

**`010.0.0.1` is 8.0.0.1 for ping and 10.0.0.1 for nginx.**

Some programs take a leading zero as a sign for octal numbers, some skip it, and some refuse the text. If one program checks an address and another one connects to it, they may mean two different machines. EightOrTen shows for one text what 19 programs and functions make of it.

**[Try it in your browser](https://cagri-yalcin.github.io/eightorten/)**. Nothing you type is sent anywhere, and no address is contacted.

![010.0.0.1 is 8.0.0.1 for six readers, 10.0.0.1 for five and no address for eight](docs/demo.png)

## Who reads what

| Text | ping, curl, browsers, .NET | iptables | Java | nginx | PostgreSQL | MySQL `INET_ATON` | Python, Go, Rust, Ruby, PHP, `net.isIP` |
|---|---|---|---|---|---|---|---|
| `010.0.0.1` | 8.0.0.1 | 8.0.0.1 | 10.0.0.1 | 10.0.0.1 | 10.0.0.1 | 10.0.0.1 | refused |
| `08.8.8.8` | refused | refused | 8.8.8.8 | 8.8.8.8 | 8.8.8.8 | 8.8.8.8 | refused |
| `10.1` | 10.0.0.1 | 10.1.0.0 | 10.0.0.1 | refused | refused | 10.0.0.1 | refused |
| `2130706433` | 127.0.0.1 | 127.0.0.1 | 127.0.0.1 | refused | refused | refused | refused |
| `1...2` | refused | refused | refused | 1.0.0.2 | refused | 1.0.0.2 | refused |

## When it matters

- **A check, then a connection.** The program looks whether an address is private, and hands the text to another one that reads it differently.
- **Lists for a firewall or a web server.** Somebody pads the numbers so that they stand in line: `192.168.010.001`. iptables blocks 192.168.8.1, nginx blocks 192.168.10.1.
- **Logs.** A search for `10.0.0.1` does not find `010.0.0.1`, and nobody knows which machine was meant.

## Search your own files

You need Node.js 20 or newer. There is nothing else to install, and files are only read.

```console
$ npx github:cagri-yalcin/eightorten --in /etc/nginx allowlist.txt
allowlist.txt:1  192.168.010.001
  192.168.8.1     private network                 libc, aton, url, curl, net, iptables
  192.168.10.1    private network                 java, nginx, postgres, mysql, mysql6

1 address is read differently.
```

It finds addresses with four parts and a leading zero. The exit code is 1 if there is one, so it can stand in a check. Without `--in` it answers for the addresses that you name.

## What to do

1. **Read it once, then pass on the result.** Check the address that came out, and connect to that one, not to the text.
2. **Refuse everything unusual.** Four numbers without leading zeros are enough. Python, Go, Rust, Ruby, PHP and `net.isIP` do that by themselves.
3. **Do not pad addresses with zeros**, in no list and no table.
4. **Write addresses in the short standard form into logs**, not the text that somebody sent.

## How it is checked

`bench/real.py` makes random texts with leading zeros, hexadecimal numbers, missing and surplus dots, spaces and numbers that are too large. The real programs read each one, and the tool has to say the same.

In the last large runs that was 701,120 texts and 12,630,829 answers, with no difference. For about 43,000 texts the readers named two different addresses, and for about 10,000 three. iptables got 25,000 texts per run, because it has to be started anew for each. Every push takes 100,000 new texts on GitHub.

Measured with glibc 2.39, Node.js 22, curl 8.5, .NET 8, iptables 1.8.10, Java 21, nginx 1.24, PostgreSQL 16, MySQL 8.0, Python 3.13, PHP 8.3, Ruby 3.2, Go 1.24 and Rust 1.97.

## Limits

- Only IPv4. IPv6 has questions of its own.
- Other versions can differ. Python, Go and Rust had versions before the middle of 2021 that took such numbers for decimal ones.
- Linux only. ping on Windows or macOS was not measured.
- nginx was asked over its `real_ip` module. `deny` was only tried by hand, with the same result.
- The search leaves out short forms such as `10.1`, because most numbers of that kind are versions. A version such as `1.02.3.4` is reported, although it is no address.

## Before this

The octal reading comes from old BSD systems. [RFC 6943](https://www.rfc-editor.org/rfc/rfc6943) describes the trouble with comparing such texts. This one adds measured answers side by side.

The fonts are Hanken Grotesk and Chivo Mono (OFL).

## Türkçe özet

`010.0.0.1` yazısı ping için 8.0.0.1, nginx için 10.0.0.1 demektir. Bazı programlar baştaki sıfırı sekizlik sayı işareti sayar, bazıları atlar, bazıları da adresi reddeder. Adresi bir program kontrol edip başka bir program bağlanıyorsa ikisi farklı makineleri kastedebilir. EightOrTen bir yazıyı 19 okuyucunun nasıl anladığını yan yana gösterir ve dosyalarındaki böyle adresleri bulur. Gerçek programlarla 701.120 rastgele yazı ve 12.630.829 cevap karşılaştırıldı, fark çıkmadı. En sağlam yol, adresi bir kez okuyup bundan sonra yazının kendisini değil çıkan adresi kullanmaktır. IPv6, Windows ve macOS kapsam dışıdır.

## Licence

MIT. Developed with Claude (AI) by İbrahim Çağrı Yalçın.
