# Conway's Game of Life - build a world and watch it evolve
W, H = 24, 12
PATTERNS = {
    "glider": {(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)},
    "blinker": {(10, 5), (11, 5), (12, 5)},
    "r-pentomino": {(11, 4), (12, 4), (10, 5), (11, 5), (11, 6)},
    "spaceship": {(1, 3), (4, 3), (5, 4), (1, 5), (5, 5), (2, 6), (3, 6), (4, 6), (5, 6)},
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


def show(cells, gen):
    print("   " + "".join(str(x % 10) for x in range(W)))
    for y in range(H):
        print(f"{y:2} " + "".join("#" if (x, y) in cells else "." for x in range(W)))
    print(f"Generation {gen}, {len(cells)} alive")


cells, gen = set(PATTERNS["glider"]), 0
print("Commands: X Y = toggle a cell, n = next generation, r N = run N generations,")
print("          p NAME = load " + "/".join(PATTERNS) + ", c = clear, q = quit")
while True:
    show(cells, gen)
    cmd = input("> ").strip().lower().split()
    if not cmd:
        cmd = ["n"]
    if cmd[0] == "q":
        break
    elif cmd[0] == "n":
        cells, gen = step(cells), gen + 1
    elif cmd[0] == "r":
        for _ in range(int(cmd[1]) if len(cmd) > 1 and cmd[1].isdigit() else 5):
            cells, gen = step(cells), gen + 1
    elif cmd[0] == "c":
        cells, gen = set(), 0
    elif cmd[0] == "p" and len(cmd) > 1 and cmd[1] in PATTERNS:
        cells, gen = set(PATTERNS[cmd[1]]), 0
    elif len(cmd) == 2 and cmd[0].isdigit() and cmd[1].isdigit():
        cell = (int(cmd[0]) % W, int(cmd[1]) % H)
        cells ^= {cell}
    else:
        print("Unknown command.")
