# Text analyzer: statistics about anything you type or paste
from collections import Counter

while True:
    text = input("Type or paste some text (empty to quit): ").strip()
    if not text:
        break
    words = [w.strip(",.!?;:\"'()").lower() for w in text.split()]
    words = [w for w in words if w]
    sentences = max(1, sum(text.count(c) for c in ".!?"))
    counts = Counter(words)
    print(f"  {len(words)} words, {len(counts)} different, {len(text)} characters, {sentences} sentence(s)")
    if words:
        print(f"  longest word: {max(words, key=len)}   average word length: {sum(map(len, words)) / len(words):.1f}")
        print(f"  reading time: about {max(1, round(len(words) / 200 * 60))} seconds")
        for word, n in counts.most_common(5):
            print(f"  {word:>12} {'#' * n} {n}")
