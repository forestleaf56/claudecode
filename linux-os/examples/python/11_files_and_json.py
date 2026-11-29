# A todo list saved to todos.json (try opening the file afterwards!)
import json
import os

FILE = "todos.json"
todos = json.load(open(FILE)) if os.path.exists(FILE) else [{"task": "Learn Python", "done": False}]


def save():
    with open(FILE, "w") as f:
        json.dump(todos, f, indent=2)


def show():
    if not todos:
        print("  (nothing to do!)")
    for i, t in enumerate(todos, 1):
        print(f"  {i}. [{'x' if t['done'] else ' '}] {t['task']}")


show()
while True:
    cmd = input("\n(a)dd, (d)one, (r)emove, (l)ist or (q)uit? ").strip().lower()[:1]
    if cmd == "a":
        task = input("New task: ").strip()
        if task:
            todos.append({"task": task, "done": False})
    elif cmd in ("d", "r"):
        num = input("Task number: ").strip()
        if num.isdigit() and 1 <= int(num) <= len(todos):
            if cmd == "d":
                todos[int(num) - 1]["done"] = True
            else:
                todos.pop(int(num) - 1)
        else:
            print("No such task.")
            continue
    elif cmd == "q":
        break
    elif cmd != "l":
        print("Please type a, d, r, l or q.")
        continue
    save()
    show()
print(f"Saved {len(todos)} tasks to {FILE}.")
