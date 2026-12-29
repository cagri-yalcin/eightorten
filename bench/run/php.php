<?php
foreach (array_slice(explode("\n", stream_get_contents(STDIN)), 0, -1) as $t) {
    $n = ip2long($t);
    echo $n === false ? "-" : long2ip($n), "\t", filter_var($t, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) === false ? "-" : long2ip(ip2long($t)), "\n";
}
