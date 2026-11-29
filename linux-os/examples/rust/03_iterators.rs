// Iterators, closures and collecting results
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

fn main() {
    loop {
        let text = ask("Numbers separated by spaces [1 2 3 4 5 6 7 8 9 10]: ");
        let text = if text.is_empty() { "1 2 3 4 5 6 7 8 9 10".to_string() } else { text };
        let numbers: Vec<i64> = text.split_whitespace().filter_map(|w| w.parse().ok()).collect();
        let evens: Vec<i64> = numbers.iter().filter(|n| *n % 2 == 0).cloned().collect();
        let squares: Vec<i64> = numbers.iter().map(|n| n * n).collect();
        println!("numbers: {:?}", numbers);
        println!("evens:   {:?}", evens);
        println!("squares: {:?}", squares);
        println!("sum: {}, max: {:?}", numbers.iter().sum::<i64>(), numbers.iter().max());
        if !again() {
            break;
        }
    }
}
