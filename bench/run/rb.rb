require "ipaddr"
$stdin.read.split("\n", -1)[0..-2].each do |t|
  a = IPAddr.new(t)
  puts a.ipv4? && a.prefix == 32 ? a.to_s : "-"
rescue IPAddr::Error
  puts "-"
end
