#include <iostream>
#include <string>
using namespace std;

// Nim: take 1-3 sticks per turn; whoever takes the LAST stick loses. Can you beat the computer?
// Ask for a number; Enter keeps the default. Returns false at end of input.
bool askInt(const string& prompt, int def, int lo, int hi, int& out) {
    for (string line;;) {
        cout << prompt << " [" << def << "]: " << flush;
        if (!getline(cin, line)) return false;
        if (line.empty()) { out = def; return true; }
        try {
            int v = stoi(line);
            if (v >= lo && v <= hi) { out = v; return true; }
        } catch (...) {}
        cout << "Please enter a number from " << lo << " to " << hi << ".\n";
    }
}

bool again() {
    string line;
    cout << "Play again? (y/n) " << flush;
    return getline(cin, line) && !line.empty() && (line[0] == 'y' || line[0] == 'Y');
}


int main() {
    do {
        int sticks;
        if (!askInt("How many sticks to start with", 21, 5, 50, sticks)) return 0;
        bool yourTurn = true;
        while (sticks > 0) {
            cout << string(sticks, '|') << "  (" << sticks << " left)\n";
            int take;
            if (yourTurn) {
                if (!askInt("Take how many (1-3)", 1, 1, 3, take)) return 0;
                if (take > sticks) { cout << "There aren't that many!\n"; continue; }
            } else {
                // winning strategy: leave a number of sticks that is 1 more than a multiple of 4
                take = (sticks - 1) % 4;
                if (take == 0) take = 1;
                cout << "I take " << take << ".\n";
            }
            sticks -= take;
            if (sticks == 0) cout << (yourTurn ? "You took the last stick - I win!\n" : "I took the last stick - you win!\n");
            yourTurn = !yourTurn;
        }
    } while (again());
    return 0;
}
