# Decorators wrap functions to add behaviour
import functools
import time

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


def timed(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        print(f"{func.__name__} took {(time.perf_counter() - start) * 1000:.2f} ms")
        return result
    return wrapper


@functools.lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)


@timed
def big_fib(n):
    return fib(n)


while True:
    n = ask_int("Which Fibonacci number", 300, 1, 900)
    print(f"fib({n}) = {big_fib(n)}")
    if not again():
        break
