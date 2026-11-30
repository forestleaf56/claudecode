#include <cctype>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// Towers of Hanoi - YOU solve it! Move all disks from A to C, never a bigger disk on a smaller one.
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


vector<int> pegs[3];
int n;

void draw() {
    for (int level = n - 1; level >= 0; level--) {
        for (auto& p : pegs) {
            int d = level < (int)p.size() ? p[level] : 0;
            string pad(n - d, ' ');
            cout << pad << (d ? "[" + string(2 * d - 1, '=') + "]" : "|") << pad << "  ";
        }
        cout << "\n";
    }
    for (int i = 0; i < 3; i++) cout << string(2 * n + 1, '-') << "  ";
    cout << "\n";
    for (char c : {'A', 'B', 'C'}) cout << string(n, ' ') << c << string(n, ' ') << "  ";
    cout << endl;
}

int where(int disk) {
    for (int p = 0; p < 3; p++) for (int d : pegs[p]) if (d == disk) return p;
    return -1;
}

// best next move to get disks 1..k onto target
bool hint(int k, int target, int& from, int& to) {
    if (k == 0) return false;
    int src = where(k);
    if (src == target) return hint(k - 1, target, from, to);
    if (hint(k - 1, 3 - src - target, from, to)) return true;
    from = src; to = target;
    return true;
}

int main() {
    do {
        if (!askInt("How many disks", 3, 1, 8, n)) return 0;
        for (auto& p : pegs) p.clear();
        for (int d = n; d >= 1; d--) pegs[0].push_back(d);
        int moves = 0;
        bool quit = false;
        cout << "Type a move like AC (from A to C), h for a hint or q to give up.\n";
        while ((int)pegs[2].size() < n) {
            draw();
            cout << "Move " << moves + 1 << ": " << flush;
            string s;
            if (!getline(cin, s)) return 0;
            string cmd;
            for (char c : s) if (!isspace((unsigned char)c)) cmd += toupper((unsigned char)c);
            if (cmd == "Q") { quit = true; break; }
            if (cmd == "H") {
                int f, t;
                if (hint(n, 2, f, t)) cout << "Hint: move the top disk from " << char('A' + f) << " to " << char('A' + t) << "\n";
                continue;
            }
            if (cmd.size() != 2 || cmd[0] < 'A' || cmd[0] > 'C' || cmd[1] < 'A' || cmd[1] > 'C' || cmd[0] == cmd[1]) { cout << "Type two peg letters, like AC.\n"; continue; }
            auto& from = pegs[cmd[0] - 'A'];
            auto& to = pegs[cmd[1] - 'A'];
            if (from.empty()) cout << "Peg " << cmd[0] << " is empty!\n";
            else if (!to.empty() && to.back() < from.back()) cout << "You can't put a bigger disk on a smaller one!\n";
            else { to.push_back(from.back()); from.pop_back(); moves++; }
        }
        if (!quit) {
            draw();
            int best = (1 << n) - 1;
            cout << "Solved in " << moves << " moves! " << (moves == best ? "Perfect - that's the minimum!" : "(The minimum is " + to_string(best) + ".)") << endl;
        }
    } while (again());
    return 0;
}
