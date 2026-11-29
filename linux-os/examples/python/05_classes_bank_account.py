# Classes, methods and exceptions: an interactive bank account
class InsufficientFunds(Exception):
    pass


class BankAccount:
    def __init__(self, owner, balance=0.0):
        self.owner = owner
        self.balance = balance
        self.history = []

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.balance += amount
        self.history.append(("deposit", amount))

    def withdraw(self, amount):
        if amount > self.balance:
            raise InsufficientFunds(f"you only have {self.balance:.2f}")
        self.balance -= amount
        self.history.append(("withdraw", amount))

    def __str__(self):
        return f"{self.owner}: {self.balance:.2f} ({len(self.history)} transactions)"


name = input("Account holder's name [Ada]: ").strip() or "Ada"
acct = BankAccount(name, 100)
print(f"Welcome, {name}! You start with 100.00")
while True:
    choice = input("\n(d)eposit, (w)ithdraw, (b)alance, (h)istory or (q)uit? ").strip().lower()[:1]
    try:
        if choice == "d":
            acct.deposit(float(input("Amount to deposit: ")))
            print(acct)
        elif choice == "w":
            acct.withdraw(float(input("Amount to withdraw: ")))
            print(acct)
        elif choice == "b":
            print(acct)
        elif choice == "h":
            for kind, amount in acct.history or [("nothing yet", 0)]:
                print(f"  {kind:<12} {amount:8.2f}")
        elif choice == "q":
            print("Goodbye!")
            break
        else:
            print("Please type d, w, b, h or q.")
    except (ValueError, InsufficientFunds) as e:
        print("Error:", e)
