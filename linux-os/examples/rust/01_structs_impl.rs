// Structs, impl blocks and traits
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

use std::fmt;

struct Rectangle {
    width: f64,
    height: f64,
}

impl Rectangle {
    fn area(&self) -> f64 {
        self.width * self.height
    }
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}

impl fmt::Display for Rectangle {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}x{}", self.width, self.height)
    }
}

fn main() {
    loop {
        let a = Rectangle { width: ask_int("First rectangle width", 10, 1, 1000) as f64, height: ask_int("First rectangle height", 8, 1, 1000) as f64 };
        let b = Rectangle { width: ask_int("Second rectangle width", 3, 1, 1000) as f64, height: ask_int("Second rectangle height", 2, 1, 1000) as f64 };
        println!("{} has area {:.1}, {} has area {:.1}", a, a.area(), b, b.area());
        println!("Can {} hold {}? {}", a, b, a.can_hold(&b));
        println!("Can {} hold {}? {}", b, a, b.can_hold(&a));
        if !again() {
            break;
        }
    }
}
