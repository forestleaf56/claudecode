# Times tables trainer (built with list comprehensions)
import random
import time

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


while True:
    table = ask_int("Practise which table (0 = all mixed)", 0, 0, 12)
    count = ask_int("How many questions", 10, 1, 50)
    pairs = [(a, b) for a in range(2, 13) for b in range(2, 13) if table in (0, a)]
    questions = random.sample(pairs, min(count, len(pairs)))
    start, wrong = time.time(), []
    for a, b in questions:
        reply = input(f"  {a} x {b} = ").strip()
        if reply != str(a * b):
            wrong.append((a, b))
            print(f"    no, it's {a * b}")
    secs = time.time() - start
    right = len(questions) - len(wrong)
    print(f"{right}/{len(questions)} correct in {secs:.0f} seconds.")
    if wrong:
        print("Practise these:", ", ".join(f"{a}x{b}" for a, b in wrong))
    if not again():
        break
