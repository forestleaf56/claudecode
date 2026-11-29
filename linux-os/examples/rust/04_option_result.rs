// Option and Result for safe error handling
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

fn parse_age(text: &str) -> Result<u32, String> {
    let n: u32 = text.trim().parse().map_err(|_| format!("'{}' is not a number", text))?;
    if n > 150 {
        return Err(format!("{} is too old to be true", n));
    }
    Ok(n)
}

fn main() {
    loop {
        let text = ask("Your age (empty to quit): ");
        if text.is_empty() {
            break;
        }
        match parse_age(&text) {
            Ok(age) => println!("In 10 years you'll be {}.", age + 10),
            Err(e) => println!("error: {}", e),
        }
    }
}
