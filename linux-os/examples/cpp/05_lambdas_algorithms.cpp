#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

// Lambdas with <algorithm> and <numeric>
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

int main() {
    do {
        int n, threshold;
        if (!askInt("How many numbers", 10, 1, 40, n)) return 0;
        if (!askInt("Find the first square above", 30, 0, 100000, threshold)) return 0;
        vector<int> v(n);
        iota(v.begin(), v.end(), 1);
        vector<int> squares;
        transform(v.begin(), v.end(), back_inserter(squares), [](int x) { return x * x; });
        int evens = count_if(squares.begin(), squares.end(), [](int x) { return x % 2 == 0; });
        cout << "squares:";
        for (int s : squares) cout << ' ' << s;
        cout << "\neven squares: " << evens << "\nsum: " << accumulate(squares.begin(), squares.end(), 0) << endl;
        auto big = find_if(squares.begin(), squares.end(), [threshold](int x) { return x > threshold; });
        if (big != squares.end()) cout << "first square above " << threshold << ": " << *big << endl;
        else cout << "no square above " << threshold << endl;
    } while (again());
    return 0;
}
