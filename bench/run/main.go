package main

import (
	"bufio"
	"fmt"
	"net"
	"os"
)

func main() {
	in := bufio.NewScanner(os.Stdin)
	for in.Scan() {
		if a := net.ParseIP(in.Text()); a != nil && a.To4() != nil {
			fmt.Println(a.To4())
		} else {
			fmt.Println("-")
		}
	}
}
