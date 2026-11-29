#include <iostream>
#include <string>
#include <unordered_map>
using namespace std;

// Recursion with memoization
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

unordered_map<int, unsigned long long> memo;

unsigned long long fib(int n) {
    if (n < 2) return n;
    auto it = memo.find(n);
    if (it != memo.end()) return it->second;
    return memo[n] = fib(n - 1) + fib(n - 2);
}

int main() {
    do {
        int n;
        if (!askInt("Which Fibonacci number", 50, 0, 93, n)) return 0;
        cout << "fib(" << n << ") = " << fib(n) << " (" << memo.size() << " values cached)" << endl;
    } while (again());
    return 0;
}
