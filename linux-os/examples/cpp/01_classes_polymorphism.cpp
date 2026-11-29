#include <cmath>
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// Virtual functions and polymorphism: build a list of shapes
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

class Shape {
public:
    virtual ~Shape() = default;
    virtual double area() const = 0;
    virtual string name() const = 0;
};

class Circle : public Shape {
    double r;
public:
    explicit Circle(double r) : r(r) {}
    double area() const override { return M_PI * r * r; }
    string name() const override { return "Circle(r=" + to_string((int)r) + ")"; }
};

class Square : public Shape {
    double s;
public:
    explicit Square(double s) : s(s) {}
    double area() const override { return s * s; }
    string name() const override { return "Square(s=" + to_string((int)s) + ")"; }
};

int main() {
    vector<unique_ptr<Shape>> shapes;
    for (string kind;;) {
        cout << "Add a (c)ircle or (s)quare, or (d)one? " << flush;
        if (!getline(cin, kind)) return 0;  // end of input
        if (kind.empty() || kind[0] == 'd') break;
        int size;
        if (kind[0] == 'c') { if (!askInt("Radius", 2, 1, 1000, size)) return 0; shapes.push_back(make_unique<Circle>(size)); }
        else if (kind[0] == 's') { if (!askInt("Side", 3, 1, 1000, size)) return 0; shapes.push_back(make_unique<Square>(size)); }
    }
    if (shapes.empty()) {
        shapes.push_back(make_unique<Circle>(1));
        shapes.push_back(make_unique<Square>(2));
    }
    double total = 0;
    for (const auto& s : shapes) {
        cout << s->name() << " area: " << s->area() << endl;
        total += s->area();
    }
    cout << "Total area: " << total << endl;
    return 0;
}
