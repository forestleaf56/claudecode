# A tiny text adventure: find the key and escape the castle
ROOMS = {
    "hall": {"text": "A dusty hall. Doors lead north and east.", "exits": {"north": "library", "east": "kitchen"}},
    "library": {"text": "Shelves of old books. Something glints under a chair.", "exits": {"south": "hall"}, "item": "key"},
    "kitchen": {"text": "A cold kitchen. A heavy locked door leads east.", "exits": {"west": "hall", "east": "garden"}},
    "garden": {"text": "Fresh air! You escaped the castle.", "exits": {}},
}
room, items, turns = "hall", set(), 0
print("Commands: go north/south/east/west, look, take, inventory, quit")
print(ROOMS[room]["text"])
while room != "garden":
    words = input("> ").strip().lower().split()
    if not words:
        continue
    verb, turns = words[0], turns + 1
    if verb == "quit":
        break
    if verb == "look":
        print(ROOMS[room]["text"], "Exits:", ", ".join(ROOMS[room]["exits"]) or "none")
    elif verb == "take":
        item = ROOMS[room].pop("item", None)
        if item:
            items.add(item)
            print(f"You take the {item}.")
        else:
            print("There's nothing to take.")
    elif verb in ("inventory", "i"):
        print("You carry:", ", ".join(items) or "nothing")
    elif verb == "go" and len(words) > 1:
        dest = ROOMS[room]["exits"].get(words[1])
        if not dest:
            print("You can't go that way.")
        elif dest == "garden" and "key" not in items:
            print("The door is locked. Maybe there's a key somewhere...")
        else:
            room = dest
            print(ROOMS[room]["text"])
    else:
        print("I don't understand that.")
if room == "garden":
    print(f"You won in {turns} turns!")
