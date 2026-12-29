use std::io::BufRead;

fn main() {
    for line in std::io::stdin().lock().lines() {
        match line.unwrap().parse::<std::net::Ipv4Addr>() {
            Ok(a) => println!("{a}"),
            Err(_) => println!("-"),
        }
    }
}
