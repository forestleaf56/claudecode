// Towers of Hanoi - YOU solve it! Move all disks from A to C, never a bigger disk on a smaller one.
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
    ask("Play again? (y/n) ").to_lowercase().starts_with('y')
}

fn draw(pegs: &[Vec<usize>; 3], n: usize) {
    for level in (0..n).rev() {
        let mut row = String::new();
        for p in pegs.iter() {
            let d = *p.get(level).unwrap_or(&0);
            let pad = " ".repeat(n - d);
            if d > 0 {
                row += &format!("{}[{}]{}  ", pad, "=".repeat(2 * d - 1), pad);
            } else {
                row += &format!("{}|{}  ", pad, pad);
            }
        }
        println!("{}", row);
    }
    println!("{}", format!("{}  ", "-".repeat(2 * n + 1)).repeat(3));
    let labels: Vec<String> = ["A", "B", "C"].iter().map(|c| format!("{}{}{}  ", " ".repeat(n), c, " ".repeat(n))).collect();
    println!("{}", labels.concat());
}

fn where_is(pegs: &[Vec<usize>; 3], disk: usize) -> usize {
    (0..3).find(|&p| pegs[p].contains(&disk)).unwrap()
}

/// best next move to get disks 1..k onto target
fn hint(pegs: &[Vec<usize>; 3], k: usize, target: usize) -> Option<(usize, usize)> {
    if k == 0 {
        return None;
    }
    let src = where_is(pegs, k);
    if src == target {
        return hint(pegs, k - 1, target);
    }
    hint(pegs, k - 1, 3 - src - target).or(Some((src, target)))
}

fn main() {
    let names = ['A', 'B', 'C'];
    loop {
        let n = ask_int("How many disks", 3, 1, 8) as usize;
        let mut pegs: [Vec<usize>; 3] = [(1..=n).rev().collect(), vec![], vec![]];
        let mut moves = 0;
        let mut quit = false;
        println!("Type a move like AC (from A to C), h for a hint or q to give up.");
        while pegs[2].len() < n {
            draw(&pegs, n);
            let cmd: String = ask(&format!("Move {}: ", moves + 1)).to_uppercase().chars().filter(|c| !c.is_whitespace()).collect();
            if cmd == "Q" {
                quit = true;
                break;
            }
            if cmd == "H" {
                if let Some((f, t)) = hint(&pegs, n, 2) {
                    println!("Hint: move the top disk from {} to {}", names[f], names[t]);
                }
                continue;
            }
            let b = cmd.as_bytes();
            if b.len() != 2 || !(b'A'..=b'C').contains(&b[0]) || !(b'A'..=b'C').contains(&b[1]) || b[0] == b[1] {
                println!("Type two peg letters, like AC.");
                continue;
            }
            let (f, t) = ((b[0] - b'A') as usize, (b[1] - b'A') as usize);
            match (pegs[f].last().copied(), pegs[t].last().copied()) {
                (None, _) => println!("Peg {} is empty!", names[f]),
                (Some(top), Some(under)) if under < top => println!("You can't put a bigger disk on a smaller one!"),
                (Some(top), _) => {
                    pegs[f].pop();
                    pegs[t].push(top);
                    moves += 1;
                }
            }
        }
        if !quit {
            draw(&pegs, n);
            let best = (1 << n) - 1;
            if moves == best {
                println!("Solved in {} moves! Perfect - that's the minimum!", moves);
            } else {
                println!("Solved in {} moves! (The minimum is {}.)", moves, best);
            }
        }
        if !again() {
            break;
        }
    }
}
