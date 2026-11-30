# Blackjack - get closer to 21 than the dealer without going over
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


def value(hand):
    total = sum(min(card, 10) for card in hand)
    if 1 in hand and total + 10 <= 21:
        total += 10
    return total


def name(hand):
    return " ".join({1: "A", 11: "J", 12: "Q", 13: "K"}.get(c, str(c)) for c in hand)


chips = 100
while chips > 0:
    bet = ask_int(f"You have {chips} chips. Bet", min(10, chips), 1, chips)
    deck = [c for c in range(1, 14) for _ in range(4)]
    random.shuffle(deck)
    you, dealer = [deck.pop(), deck.pop()], [deck.pop(), deck.pop()]
    print(f"Dealer shows: {name(dealer[:1])} ?")
    while value(you) < 21:
        print(f"Your hand: {name(you)} = {value(you)}")
        if input("(h)it or (s)tand? ").strip().lower().startswith("h"):
            you.append(deck.pop())
        else:
            break
    print(f"Your hand: {name(you)} = {value(you)}")
    if value(you) > 21:
        print("Bust! You lose.")
        chips -= bet
    else:
        while value(dealer) < 17:
            dealer.append(deck.pop())
        print(f"Dealer: {name(dealer)} = {value(dealer)}")
        if value(dealer) > 21 or value(you) > value(dealer):
            print("You win!")
            chips += bet
        elif value(you) < value(dealer):
            print("Dealer wins.")
            chips -= bet
        else:
            print("Push - it's a tie.")
    if chips and not again():
        break
print(f"You leave the table with {chips} chips.")
