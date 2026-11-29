#include <stdio.h>
#include <stdlib.h>
#include <math.h>

/* Structs: enter a route of points and measure it */
typedef struct {
    double x;
    double y;
} Point;

double distance(Point a, Point b) {
    double dx = a.x - b.x, dy = a.y - b.y;
    return sqrt(dx * dx + dy * dy);
}

int main(void) {
    Point route[20];
    int n = 0;
    char line[128];
    printf("Enter points as \"x y\" (empty line when done).\n");
    while (n < 20) {
        printf("Point %d: ", n + 1);
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) return 0;
        if (line[0] == '\n') break;
        if (sscanf(line, "%lf %lf", &route[n].x, &route[n].y) == 2) n++;
        else printf("Please type two numbers, like: 3 4\n");
    }
    if (n < 2) {
        Point demo[] = {{0, 0}, {3, 4}, {6, 8}, {6, 0}};
        printf("Using a demo route.\n");
        for (n = 0; n < 4; n++) route[n] = demo[n];
    }
    double total = 0;
    for (int i = 1; i < n; i++) {
        double d = distance(route[i - 1], route[i]);
        printf("(%g,%g) -> (%g,%g): %.2f\n", route[i - 1].x, route[i - 1].y, route[i].x, route[i].y, d);
        total += d;
    }
    printf("Total distance: %.2f\n", total);
    return 0;
}
