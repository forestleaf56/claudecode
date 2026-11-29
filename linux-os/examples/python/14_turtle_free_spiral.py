# Draw a spiral of stars using only print (no graphics needed)
import math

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
    size = ask_int("Spiral size", 21, 9, 41)
    turn = ask_int("Tightness (1-9)", 4, 1, 9)
    grid = [[" "] * size for _ in range(size)]
    for i in range(size * 7):
        angle = i * (0.15 + turn * 0.05)
        r = i * size / (size * 15)
        x = int(size / 2 + r * math.cos(angle))
        y = int(size / 2 + r * math.sin(angle))
        if 0 <= x < size and 0 <= y < size:
            grid[y][x] = "*"
    for row in grid:
        print(" ".join(row))
    if not again():
        break
