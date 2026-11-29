# ASCII Mandelbrot set - zoom in on interesting spots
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


SPOTS = {1: (-0.6, 0.0, 1.5), 2: (-0.745, 0.11, 0.06), 3: (-1.25, 0.0, 0.25), 4: (0.28, 0.008, 0.02)}
chars = " .:-=+*#%@"

while True:
    print("Spots: 1 = whole set, 2 = seahorse valley, 3 = antenna, 4 = elephant valley")
    cx, cy, size = SPOTS[ask_int("Which spot", 1, 1, 4)]
    depth = ask_int("Detail (iterations)", 40, 10, 400)
    for row in range(22):
        line = ""
        for col in range(70):
            c = complex(cx + (col - 35) * size / 30, cy + (row - 11) * size / 12)
            z, n = 0, 0
            while abs(z) <= 2 and n < depth:
                z = z * z + c
                n += 1
            line += chars[n * (len(chars) - 1) // depth]
        print(line)
    if not again():
        break
