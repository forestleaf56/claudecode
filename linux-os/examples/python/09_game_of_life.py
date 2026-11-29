# Conway's Game of Life in the terminal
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


W, H = 24, 12
PATTERNS = {
    "glider": {(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)},
    "blinker": {(10, 5), (11, 5), (12, 5)},
    "r-pentomino": {(11, 4), (12, 4), (10, 5), (11, 5), (11, 6)},
}


def step(alive):
    counts = {}
    for (x, y) in alive:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if dx or dy:
                    key = ((x + dx) % W, (y + dy) % H)
                    counts[key] = counts.get(key, 0) + 1
    return {c for c, n in counts.items() if n == 3 or (n == 2 and c in alive)}


while True:
    name = input(f"Pattern ({', '.join(PATTERNS)}) [glider]: ").strip().lower() or "glider"
    cells = PATTERNS.get(name, PATTERNS["glider"])
    gens = ask_int("Generations to show", 4, 1, 50)
    for gen in range(gens):
        print(f"Generation {gen} - {len(cells)} alive")
        for y in range(H):
            print("".join("#" if (x, y) in cells else "." for x in range(W)))
        cells = step(cells)
        print()
    if not again():
        break
