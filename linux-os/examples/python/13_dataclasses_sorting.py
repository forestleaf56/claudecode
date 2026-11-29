# Dataclasses and sorting with keys
from dataclasses import dataclass


@dataclass
class Planet:
    name: str
    moons: int
    distance_au: float


planets = [
    Planet("Mercury", 0, 0.39), Planet("Venus", 0, 0.72), Planet("Earth", 1, 1.0), Planet("Mars", 2, 1.52),
    Planet("Jupiter", 95, 5.2), Planet("Saturn", 146, 9.58), Planet("Uranus", 28, 19.2), Planet("Neptune", 16, 30.1),
]
KEYS = {"n": ("name", lambda p: p.name), "m": ("moons", lambda p: -p.moons), "d": ("distance", lambda p: p.distance_au)}

while True:
    k = input("Sort planets by (n)ame, (m)oons or (d)istance - or (q)uit? ").strip().lower()[:1]
    if k == "q":
        break
    label, key = KEYS.get(k, KEYS["d"])
    print(f"Sorted by {label}:")
    for p in sorted(planets, key=key):
        print(f"  {p.name:8} {p.moons:4} moons {p.distance_au:6.2f} AU")
