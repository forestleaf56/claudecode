#include <algorithm>
#include <cctype>
#include <functional>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// Computer science quiz - each question checks your answer with a lambda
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


struct Question {
    string text;
    function<bool(string)> check;
    string answer;
};

string lower(string s) { transform(s.begin(), s.end(), s.begin(), [](unsigned char c) { return tolower(c); }); return s; }

int main() {
    vector<Question> quiz = {
        {"How many bits are in a byte?", [](string a) { return a == "8"; }, "8"},
        {"What is 0b1010 in decimal?", [](string a) { return a == "10"; }, "10"},
        {"Which data structure is last-in, first-out?", [](string a) { return lower(a).find("stack") != string::npos; }, "a stack"},
        {"What does CPU stand for?", [](string a) { return lower(a).find("central processing unit") != string::npos; }, "Central Processing Unit"},
        {"What is 2 to the power of 10?", [](string a) { return a == "1024"; }, "1024"},
        {"Can you name a sorting algorithm?", [](string a) { string s = lower(a); for (string k : {"bubble", "quick", "merge", "insertion", "selection", "heap", "radix"}) if (s.find(k) != string::npos) return true; return false; }, "e.g. quicksort"},
        {"In C++, what keyword makes a lambda capture everything by reference? (symbol)", [](string a) { return a.find('&') != string::npos; }, "[&]"},
    };
    do {
        int score = 0;
        for (size_t i = 0; i < quiz.size(); i++) {
            cout << i + 1 << ". " << quiz[i].text << " " << flush;
            string a;
            if (!getline(cin, a)) return 0;
            if (quiz[i].check(a)) { score++; cout << "   Correct!\n"; }
            else cout << "   Not quite - " << quiz[i].answer << "\n";
        }
        cout << "You scored " << score << "/" << quiz.size() << (score == (int)quiz.size() ? " - perfect!" : "") << endl;
    } while (again());
    return 0;
}
