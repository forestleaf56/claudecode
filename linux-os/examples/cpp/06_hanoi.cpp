#include <iostream>
#include <string>
using namespace std;

// Recursion: Towers of Hanoi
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
    cout << "Run again? (y/n) " << flush;
    return getline(cin, line) && !line.empty() && (line[0] == 'y' || line[0] == 'Y');
}

long moves = 0;

void hanoi(int n, char from, char to, char via, bool show) {
    if (n == 0) return;
    hanoi(n - 1, from, via, to, show);
    ++moves;
    if (show) cout << moves << ". move disk " << n << " from " << from << " to " << to << "\n";
    hanoi(n - 1, via, to, from, show);
}

int main() {
    do {
        int disks;
        if (!askInt("How many disks", 3, 1, 25, disks)) return 0;
        moves = 0;
        hanoi(disks, 'A', 'C', 'B', disks <= 6);
        cout << "Solved " << disks << " disks in " << moves << " moves." << endl;
    } while (again());
    return 0;
}
