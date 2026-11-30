# Tic-tac-toe against an unbeatable computer (minimax)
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


LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)]


def winner(b):
    for a, c, d in LINES:
        if b[a] != " " and b[a] == b[c] == b[d]:
            return b[a]
    return "draw" if " " not in b else None


def minimax(b, player):
    w = winner(b)
    if w:
        return {"O": 1, "X": -1, "draw": 0}[w], None
    best = (-2, None) if player == "O" else (2, None)
    for i in range(9):
        if b[i] == " ":
            b[i] = player
            score, _ = minimax(b, "X" if player == "O" else "O")
            b[i] = " "
            if (player == "O" and score > best[0]) or (player == "X" and score < best[0]):
                best = (score, i)
    return best


def show(b):
    for r in range(3):
        print(" " + " | ".join(b[r * 3 + c] if b[r * 3 + c] != " " else str(r * 3 + c + 1) for c in range(3)))
        if r < 2:
            print("---+---+---")


while True:
    board = [" "] * 9
    turn = "X" if input("Do you want to start? (y/n) ").strip().lower() != "n" else "O"
    while not winner(board):
        if turn == "X":
            show(board)
            spot = ask_int("Your move (1-9)", next(i + 1 for i in range(9) if board[i] == " "), 1, 9) - 1
            if board[spot] != " ":
                print("That square is taken.")
                continue
            board[spot] = "X"
        else:
            board[minimax(board, "O")[1]] = "O"
        turn = "O" if turn == "X" else "X"
    show(board)
    w = winner(board)
    print("It's a draw!" if w == "draw" else "You win!?" if w == "X" else "I win!")
    if not again():
        break
