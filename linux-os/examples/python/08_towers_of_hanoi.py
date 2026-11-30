# Towers of Hanoi - YOU solve it!
# Move all disks from peg A to peg C. Move one disk at a time and never put a bigger disk on a smaller one.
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


def draw(pegs, n):
    for level in range(n - 1, -1, -1):
        row = ""
        for p in "ABC":
            if level < len(pegs[p]):
                d = pegs[p][level]
                row += " " * (n - d) + "[" + "=" * (2 * d - 1) + "]" + " " * (n - d)
            else:
                row += " " * n + "|" + " " * n
            row += "  "
        print(row)
    print(("-" * (2 * n + 1) + "  ") * 3)
    print("".join(f"{p:^{2 * n + 1}}  " for p in "ABC"))


def hint(pegs, k, target):
    """The best next move to get disks 1..k onto target (or None if they're already there)."""
    if k == 0:
        return None
    where = {d: p for p in pegs for d in pegs[p]}
    src = where[k]
    if src == target:
        return hint(pegs, k - 1, target)
    other = ({"A", "B", "C"} - {src, target}).pop()
    return hint(pegs, k - 1, other) or (src, target)


while True:
    n = ask_int("How many disks", 3, 1, 8)
    pegs = {"A": list(range(n, 0, -1)), "B": [], "C": []}
    moves = 0
    print("Type a move like 'AC' (from A to C), 'h' for a hint or 'q' to give up.")
    while len(pegs["C"]) < n:
        draw(pegs, n)
        cmd = input(f"Move {moves + 1}: ").strip().upper().replace(" ", "").replace("TO", "")
        if cmd == "Q":
            break
        if cmd == "H":
            a, b = hint(pegs, n, "C")
            print(f"Hint: move the top disk from {a} to {b}")
            continue
        if len(cmd) != 2 or cmd[0] not in pegs or cmd[1] not in pegs or cmd[0] == cmd[1]:
            print("Type two peg letters, like AC.")
            continue
        a, b = cmd[0], cmd[1]
        if not pegs[a]:
            print(f"Peg {a} is empty!")
        elif pegs[b] and pegs[b][-1] < pegs[a][-1]:
            print("You can't put a bigger disk on a smaller one!")
        else:
            pegs[b].append(pegs[a].pop())
            moves += 1
    else:
        draw(pegs, n)
        best = 2 ** n - 1
        print(f"Solved in {moves} moves! " + ("Perfect - that's the minimum!" if moves == best else f"(The minimum is {best}.)"))
    if not again():
        break
