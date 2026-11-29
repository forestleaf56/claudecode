#include <iostream>
#include <string>
using namespace std;

// Function templates work with any comparable type
template <typename T>
T biggest(T a, T b, T c) {
    T m = a;
    if (b > m) m = b;
    if (c > m) m = c;
    return m;
}

int main() {
    double a, b, c;
    cout << "Three numbers: " << flush;
    if (!(cin >> a >> b >> c)) return 0;
    cout << "Biggest number: " << biggest(a, b, c) << endl;
    string x, y, z;
    cout << "Three words: " << flush;
    if (!(cin >> x >> y >> z)) return 0;
    cout << "Last alphabetically: " << biggest(x, y, z) << endl;
    return 0;
}
