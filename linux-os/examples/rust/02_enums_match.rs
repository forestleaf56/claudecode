// Enums with data and pattern matching: a tiny command language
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

enum Command {
    Move { x: i32, y: i32 },
    Say(String),
    Jump(u32),
    Quit,
    Unknown(String),
}

fn parse(line: &str) -> Command {
    let parts: Vec<&str> = line.split_whitespace().collect();
    match parts.as_slice() {
        ["move", x, y] => match (x.parse(), y.parse()) {
            (Ok(x), Ok(y)) => Command::Move { x, y },
            _ => Command::Unknown(line.to_string()),
        },
        ["say", rest @ ..] => Command::Say(rest.join(" ")),
        ["jump", h] => h.parse().map(Command::Jump).unwrap_or(Command::Unknown(line.to_string())),
        ["quit"] | [] => Command::Quit,
        _ => Command::Unknown(line.to_string()),
    }
}

fn main() {
    let (mut x, mut y) = (0, 0);
    println!("Commands: move X Y, say TEXT, jump H, quit");
    loop {
        match parse(&ask("> ")) {
            Command::Move { x: 0, y: 0 } => println!("staying put"),
            Command::Move { x: dx, y: dy } => {
                x += dx;
                y += dy;
                println!("moved to ({}, {})", x, y)
            }
            Command::Say(text) => println!("robot says \"{}\"", text),
            Command::Jump(h) if h > 10 => println!("SUPER jump {}m!", h),
            Command::Jump(h) => println!("jump {}m", h),
            Command::Quit => {
                println!("bye from ({}, {})", x, y);
                break;
            }
            Command::Unknown(s) => println!("I don't understand '{}'", s),
        }
    }
}
