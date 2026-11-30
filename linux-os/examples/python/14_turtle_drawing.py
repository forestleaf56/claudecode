# Turtle drawing in the terminal: steer a turtle that draws as it walks
W, H = 40, 16
grid = [[" "] * W for _ in range(H)]
x, y, d, pen = W // 2, H // 2, 0, True
DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]
ARROWS = ">v<^"

print("f N = forward N steps, l / r = turn left/right, u / p = pen up/down, c = clear, q = quit")
print("Tip: try  f 8, r, f 4, r, f 8, r, f 4  to draw a rectangle")
while True:
    for row_y, row in enumerate(grid):
        line = "".join(ARROWS[d] if (cx == x and row_y == y) else ch for cx, ch in enumerate(row))
        print("|" + line + "|")
    cmd = input(f"turtle ({'pen down' if pen else 'pen up'})> ").strip().lower().split()
    if not cmd:
        continue
    if cmd[0] == "q":
        break
    if cmd[0] == "f":
        steps = int(cmd[1]) if len(cmd) > 1 and cmd[1].isdigit() else 1
        for _ in range(steps):
            if pen:
                grid[y][x] = "-" if d % 2 == 0 else "|"
            x, y = max(0, min(W - 1, x + DIRS[d][0])), max(0, min(H - 1, y + DIRS[d][1]))
    elif cmd[0] == "r":
        d = (d + 1) % 4
    elif cmd[0] == "l":
        d = (d - 1) % 4
    elif cmd[0] == "u":
        pen = False
    elif cmd[0] == "p":
        pen = True
    elif cmd[0] == "c":
        grid = [[" "] * W for _ in range(H)]
