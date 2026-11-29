#include <algorithm>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

// Count words with std::map, then sort by frequency
int main() {
    for (string text;;) {
        cout << "Type a sentence (empty line to quit): " << flush;
        if (!getline(cin, text) || text.empty()) return 0;
        map<string, int> counts;
        istringstream in(text);
        for (string word; in >> word;) {
            word.erase(remove_if(word.begin(), word.end(), [](char c) { return ispunct((unsigned char)c); }), word.end());
            transform(word.begin(), word.end(), word.begin(), ::tolower);
            if (!word.empty()) counts[word]++;
        }
        vector<pair<string, int>> items(counts.begin(), counts.end());
        sort(items.begin(), items.end(), [](const auto& a, const auto& b) { return a.second > b.second; });
        for (const auto& [w, n] : items) cout << "  " << w << ": " << string(n, '#') << " " << n << endl;
    }
}
