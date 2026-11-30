# Speed math - a decorator times every answer you give
import functools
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


times = []


def timed(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        times.append(time.perf_counter() - start)
        print(f"    ({times[-1]:.1f} s)")
        return result
    return wrapper


@timed
def ask_question(a, op, b):
    return input(f"  {a} {op} {b} = ").strip()


OPS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "x": lambda a, b: a * b}
while True:
    rounds, score = ask_int("How many questions", 10, 1, 50), 0
    times.clear()
    for _ in range(rounds):
        op = random.choice(list(OPS))
        a, b = random.randint(2, 12), random.randint(2, 12)
        if op == "-" and b > a:
            a, b = b, a
        if ask_question(a, op, b) == str(OPS[op](a, b)):
            score += 1
        else:
            print(f"    answer: {OPS[op](a, b)}")
    print(f"{score}/{rounds} right, average {sum(times) / len(times):.1f} s, fastest {min(times):.1f} s")
    if not again():
        break
