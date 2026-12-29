# iptables. Without a network, so that a name is not looked up.
while IFS= read -r t; do
  r=$(iptables-translate -A INPUT -s "$t" -j DROP 2>/dev/null | sed -n "s/.*ip saddr \([0-9.]*\) .*/\1/p")
  echo "${r:--}"
done
