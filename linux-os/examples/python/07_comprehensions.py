# List, dict and set comprehensions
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


while True:
    n = ask_int("Use numbers up to", 10, 2, 30)
    squares = [k * k for k in range(1, n + 1)]
    evens = [k for k in squares if k % 2 == 0]
    word = input("A word for the set demo [mississippi]: ").strip() or "mississippi"
    print("squares:", squares)
    print("even squares:", evens)
    print("letter counts:", {ch: word.count(ch) for ch in sorted(set(word))})
    print("multiplication table:")
    for r in range(1, min(n, 9) + 1):
        print(" ".join(f"{r * c:3}" for c in range(1, min(n, 9) + 1)))
    if not again():
        break
