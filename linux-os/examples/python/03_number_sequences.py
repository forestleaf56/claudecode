# What comes next? Spot the pattern in number sequences
import random

def ask_int(prompt, default, lo=1, hi=10**6):
    """Ask for a whole number; pressing Enter uses the default."""
    while True:
        text = input(f"{prompt} [{default}]: ").strip()
        if not text:
            return default
        if text.lstrip("-").isdigit() and lo <= int(text) <= hi:
            return int(text)
        print(f"Please enter a number from {lo} to {hi}.")


def again():
    return input("Play again? (y/n) ").strip().lower() in ("y", "yes")


def fib():
    a, b = random.randint(1, 3), random.randint(1, 4)
    while True:
        yield a
        a, b = b, a + b


def arithmetic():
    a, d = random.randint(1, 20), random.randint(2, 9)
    while True:
        yield a
        a += d


def geometric():
    a, r = random.randint(1, 4), random.randint(2, 3)
    while True:
        yield a
        a *= r


def squares():
    n = random.randint(1, 6)
    while True:
        yield n * n
        n += 1


KINDS = {"adding the same number": arithmetic, "multiplying": geometric, "square numbers": squares, "add the two before (Fibonacci-style)": fib}

while True:
    score, rounds = 0, ask_int("How many puzzles", 6, 1, 30)
    for i in range(1, rounds + 1):
        name, gen = random.choice(list(KINDS.items()))
        it = gen()
        seq = [next(it) for _ in range(6)]
        shown, answer = seq[:5], seq[5]
        reply = input(f"{i}. {', '.join(map(str, shown))}, ? ").strip()
        if reply == str(answer):
            score += 1
            print("  Yes!")
        else:
            print(f"  It was {answer} ({name}).")
    print(f"Score: {score}/{rounds}")
    if not again():
        break
