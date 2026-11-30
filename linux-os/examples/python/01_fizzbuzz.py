# FizzBuzz - the counting game. Take turns with the computer:
# say the next number, but "Fizz" for multiples of 3, "Buzz" for 5 and "FizzBuzz" for both.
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


def answer(n):
    return "FizzBuzz" if n % 15 == 0 else "Fizz" if n % 3 == 0 else "Buzz" if n % 5 == 0 else str(n)


while True:
    lives = ask_int("How many lives", 3, 1, 9)
    n, best = 1, 0
    print("I start! Type your answer when it's your turn.")
    while lives:
        print(f"Computer: {answer(n)}")
        n += 1
        reply = input(f"You ({'♥' * lives}): ").strip()
        if reply.lower() == answer(n).lower():
            best = n
        else:
            lives -= 1
            print(f"Oops! The answer was {answer(n)}.")
        n += 1
    print(f"Game over - you got as far as {best}.")
    if not again():
        break
