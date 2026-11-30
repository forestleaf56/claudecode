# Address book with dataclasses - add, search, sort and delete contacts
from dataclasses import dataclass


@dataclass
class Contact:
    name: str
    phone: str
    city: str


book = [Contact("Ada Lovelace", "555-0101", "London"), Contact("Alan Turing", "555-0199", "Manchester")]


def show(items):
    if not items:
        print("  (none)")
    for i, c in enumerate(items, 1):
        print(f"  {i}. {c.name:<18} {c.phone:<10} {c.city}")


while True:
    cmd = input("\n(l)ist, (a)dd, (f)ind, (s)ort, (d)elete or (q)uit? ").strip().lower()[:1]
    if cmd == "q":
        break
    if cmd == "l":
        show(book)
    elif cmd == "a":
        name = input("  Name: ").strip()
        if name:
            book.append(Contact(name, input("  Phone: ").strip(), input("  City: ").strip()))
            print(f"  Added {name}.")
    elif cmd == "f":
        q = input("  Search for: ").strip().lower()
        show([c for c in book if q in c.name.lower() or q in c.city.lower() or q in c.phone])
    elif cmd == "s":
        key = input("  Sort by (n)ame or (c)ity? ").strip().lower()[:1]
        book.sort(key=lambda c: c.city.lower() if key == "c" else c.name.lower())
        show(book)
    elif cmd == "d":
        show(book)
        num = input("  Delete number: ").strip()
        if num.isdigit() and 1 <= int(num) <= len(book):
            print(f"  Deleted {book.pop(int(num) - 1).name}.")
