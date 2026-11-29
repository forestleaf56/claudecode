# Generators produce values lazily, one at a time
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
    return input("Run again? (y/n) ").strip().lower() in ("y", "yes")


def fibonacci():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b


while True:
    count = ask_int("How many Fibonacci numbers", 20, 1, 500)
    for i, n in enumerate(fibonacci()):
        if i >= count:
            break
        print(f"F({i:3}) = {n}")
    if not again():
        break
