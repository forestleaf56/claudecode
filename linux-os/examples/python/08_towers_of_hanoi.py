# Recursion: Towers of Hanoi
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


def hanoi(n, source, target, spare, moves):
    if n == 0:
        return
    hanoi(n - 1, source, spare, target, moves)
    moves.append((n, source, target))
    hanoi(n - 1, spare, target, source, moves)


while True:
    disks = ask_int("How many disks", 3, 1, 10)
    moves = []
    hanoi(disks, "A", "C", "B", moves)
    show = len(moves) <= 64 or input(f"{len(moves)} moves - show them all? (y/n) ").lower().startswith("y")
    if show:
        for i, (d, a, b) in enumerate(moves, 1):
            print(f"{i:4}. move disk {d} from {a} to {b}")
    print(f"Solved {disks} disks in {len(moves)} moves (2^{disks} - 1).")
    if not again():
        break
