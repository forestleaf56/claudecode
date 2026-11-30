# Rock, paper, scissors - the computer learns your favourite move!
import random
from collections import Counter

BEATS = {"rock": "scissors", "paper": "rock", "scissors": "paper"}
history, score = Counter(), {"you": 0, "me": 0, "draw": 0}
print("Type rock, paper or scissors (r/p/s). Empty line to stop.")
while True:
    move = input("Your move: ").strip().lower()
    if not move:
        break
    move = {"r": "rock", "p": "paper", "s": "scissors"}.get(move[:1])
    if not move:
        continue
    # predict the player's favourite move and play what beats it
    fav = history.most_common(1)[0][0] if history and random.random() < 0.7 else random.choice(list(BEATS))
    mine = next(m for m, loses in BEATS.items() if loses == fav)
    history[move] += 1
    result = "draw" if move == mine else "you" if BEATS[move] == mine else "me"
    score[result] += 1
    print(f"  I chose {mine}. " + {"draw": "Draw!", "you": "You win!", "me": "I win!"}[result])
print(f"Final score - you {score['you']}, me {score['me']}, draws {score['draw']}")
