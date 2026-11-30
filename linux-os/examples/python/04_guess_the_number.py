# Guess the number - you guess mine, or I guess yours!
import random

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


while True:
    mode = input("(1) you guess my number, (2) I guess yours, (q)uit? ").strip().lower()
    if mode.startswith("q") or mode == "":
        break
    top = ask_int("Numbers from 1 to", 100, 10, 1_000_000)
    if mode == "1":
        secret, tries = random.randint(1, top), 0
        while True:
            guess = ask_int("Your guess", (1 + top) // 2, 1, top)
            tries += 1
            if guess < secret:
                print("Higher!")
            elif guess > secret:
                print("Lower!")
            else:
                print(f"Correct! {tries} tries.")
                break
    else:
        print(f"Think of a number from 1 to {top}. Answer h (higher), l (lower) or c (correct).")
        lo, hi, tries = 1, top, 0
        while lo <= hi:
            mid = (lo + hi) // 2
            tries += 1
            reply = input(f"Is it {mid}? ").strip().lower()[:1]
            if reply == "c":
                print(f"Got it in {tries} tries!")
                break
            if reply == "h":
                lo = mid + 1
            elif reply == "l":
                hi = mid - 1
        else:
            print("Hmm, your answers don't add up - did you change your number?")
