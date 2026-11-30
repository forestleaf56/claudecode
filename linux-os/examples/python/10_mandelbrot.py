# Mandelbrot explorer - move around and zoom into the fractal
chars = " .:-=+*#%@"
cx, cy, size, depth = -0.6, 0.0, 1.5, 40


def render():
    for row in range(20):
        line = ""
        for col in range(64):
            c = complex(cx + (col - 32) * size / 26, cy + (row - 10) * size / 10)
            z, n = 0, 0
            while abs(z) <= 2 and n < depth:
                z = z * z + c
                n += 1
            line += chars[n * (len(chars) - 1) // depth]
        print(line)
    print(f"centre ({cx:.5f}, {cy:.5f})  zoom x{1.5 / size:.0f}  detail {depth}")


print("w/a/s/d = move, + / - = zoom in/out, i = more detail, r = reset, q = quit")
render()
while True:
    cmd = input("> ").strip().lower()
    if cmd == "q":
        break
    for ch in cmd or "+":
        if ch == "w":
            cy -= size / 3
        elif ch == "s":
            cy += size / 3
        elif ch == "a":
            cx -= size / 2
        elif ch == "d":
            cx += size / 2
        elif ch == "+":
            size /= 2
            depth = min(400, depth + 10)
        elif ch == "-":
            size *= 2
        elif ch == "i":
            depth = min(400, depth + 30)
        elif ch == "r":
            cx, cy, size, depth = -0.6, 0.0, 1.5, 40
    render()
