# Hangman - guess the word one letter at a time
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


WORDS = ["python", "keyboard", "terminal", "cloud", "galaxy", "penguin", "rainbow", "volcano", "puzzle", "dragon", "library", "satellite"]
GALLOWS = ["", "  O", "  O\n  |", "  O\n /|", "  O\n /|\\", "  O\n /|\\\n /", "  O\n /|\\\n / \\"]

while True:
    word, guessed, misses = random.choice(WORDS), set(), 0
    while misses < 6:
        shown = " ".join(c if c in guessed else "_" for c in word)
        print(GALLOWS[misses])
        print(f"\n  {shown}    misses: {misses}/6   tried: {' '.join(sorted(guessed)) or '-'}")
        if "_" not in shown:
            print("You got it!")
            break
        letter = input("Letter (or the whole word): ").strip().lower()
        if len(letter) > 1:
            if letter == word:
                print("Brilliant - you guessed the word!")
                break
            misses += 1
        elif letter.isalpha() and letter not in guessed:
            guessed.add(letter)
            if letter not in word:
                misses += 1
    else:
        print(GALLOWS[6])
        print(f"Out of guesses - the word was '{word}'.")
    if not again():
        break
