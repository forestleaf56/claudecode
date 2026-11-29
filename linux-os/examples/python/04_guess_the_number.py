# A guessing game: type your guesses in the terminal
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
    return input("Run again? (y/n) ").strip().lower() in ("y", "yes")


while True:
    top = ask_int("Guess a number between 1 and", 100, 10, 10000)
    secret = random.randint(1, top)
    tries = 0
    print(f"I'm thinking of a number between 1 and {top}.")
    while True:
        guess = ask_int("Your guess", top // 2, 1, top)
        tries += 1
        if guess < secret:
            print("Too low!")
        elif guess > secret:
            print("Too high!")
        else:
            print(f"Correct! You got it in {tries} tries.")
            break
    if not again():
        break
