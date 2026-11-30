# Prime or not? A quiz - plus a checker for any number you like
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


def is_prime(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True


def factors(n):
    out, d = [], 2
    while d * d <= n:
        while n % d == 0:
            out.append(d)
            n //= d
        d += 1
    return out + ([n] if n > 1 else [])


while True:
    mode = input("(q)uiz, (c)heck a number, or e(x)it? ").strip().lower()[:1]
    if mode == "x" or mode == "":
        break
    if mode == "c":
        n = ask_int("Number to check", 97, 1, 10**12)
        print(f"{n} is prime!" if is_prime(n) else f"{n} = {' x '.join(map(str, factors(n))) or n}")
        continue
    score, rounds = 0, ask_int("How many questions", 8, 1, 50)
    for i in range(1, rounds + 1):
        n = random.randint(2, 120)
        guess = input(f"{i}/{rounds}  Is {n} prime? (y/n) ").strip().lower().startswith("y")
        if guess == is_prime(n):
            score += 1
            print("  Correct!")
        else:
            print(f"  No - {n} {'is prime' if is_prime(n) else '= ' + ' x '.join(map(str, factors(n)))}.")
    print(f"You scored {score}/{rounds}.")
