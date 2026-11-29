# Sieve of Eratosthenes: find all primes below a limit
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


def primes_below(limit):
    is_prime = [True] * limit
    is_prime[0:2] = [False, False]
    for n in range(2, int(limit ** 0.5) + 1):
        if is_prime[n]:
            for multiple in range(n * n, limit, n):
                is_prime[multiple] = False
    return [n for n, p in enumerate(is_prime) if p]


while True:
    limit = ask_int("Find primes below", 100, 3, 100000)
    primes = primes_below(limit)
    print(f"{len(primes)} primes below {limit}:")
    print(primes if len(primes) <= 200 else primes[:100] + ["..."] + primes[-10:])
    if not again():
        break
