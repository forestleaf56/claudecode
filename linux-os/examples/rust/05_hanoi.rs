// Recursion: Towers of Hanoi
use std::io::{self, Write};

/// Print a prompt and read a line; exits quietly at end of input.
fn ask(prompt: &str) -> String {
    print!("{}", prompt);
    io::stdout().flush().unwrap();
    let mut line = String::new();
    if io::stdin().read_line(&mut line).unwrap_or(0) == 0 {
        std::process::exit(0);
    }
    line.trim().to_string()
}

/// Ask for a number; Enter keeps the default.
#[allow(dead_code)]
fn ask_int(prompt: &str, def: i64, lo: i64, hi: i64) -> i64 {
    loop {
        let text = ask(&format!("{} [{}]: ", prompt, def));
        if text.is_empty() {
            return def;
        }
        match text.parse::<i64>() {
            Ok(v) if v >= lo && v <= hi => return v,
            _ => println!("Please enter a number from {} to {}.", lo, hi),
        }
    }
}

#[allow(dead_code)]
fn again() -> bool {
    ask("Run again? (y/n) ").to_lowercase().starts_with('y')
}

fn hanoi(n: u32, from: char, to: char, via: char, moves: &mut u64, show: bool) {
    if n == 0 {
        return;
    }
    hanoi(n - 1, from, via, to, moves, show);
    *moves += 1;
    if show {
        println!("{:4}. move disk {} from {} to {}", moves, n, from, to);
    }
    hanoi(n - 1, via, to, from, moves, show);
}

fn main() {
    loop {
        let disks = ask_int("How many disks", 3, 1, 25) as u32;
        let mut moves = 0;
        hanoi(disks, 'A', 'C', 'B', &mut moves, disks <= 6);
        println!("Solved {} disks in {} moves.", disks, moves);
        if !again() {
            break;
        }
    }
}
