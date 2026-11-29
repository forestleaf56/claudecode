# Count word frequencies with Counter
from collections import Counter

SAMPLE = "It was the best of times, it was the worst of times, it was the age of wisdom"

while True:
    text = input("Type a sentence (Enter for a sample, q to quit): ").strip()
    if text.lower() == "q":
        break
    text = text or SAMPLE
    words = [w.strip(",.!?;:").lower() for w in text.split() if w.strip(",.!?;:")]
    counts = Counter(words)
    print(f"{len(words)} words, {len(counts)} different")
    for word, n in counts.most_common(8):
        print(f"{word:>12} {'#' * n} {n}")
