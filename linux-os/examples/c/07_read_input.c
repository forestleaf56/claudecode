#include <stdio.h>

/* Reads numbers until you type an empty line, then prints statistics */
int main(void) {
    char line[128];
    double x, total = 0, lo = 0, hi = 0;
    int count = 0;
    printf("Type numbers, one per line. Empty line to finish.\n");
    for (;;) {
        printf("Number %d: ", count + 1);
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) return 0;  /* end of input */
        if (line[0] == '\n') break;
        if (sscanf(line, "%lf", &x) != 1) { printf("That's not a number.\n"); continue; }
        if (count == 0 || x < lo) lo = x;
        if (count == 0 || x > hi) hi = x;
        total += x;
        count++;
    }
    if (count) printf("\n%d numbers: sum = %.2f, average = %.2f, min = %g, max = %g\n", count, total, total / count, lo, hi);
    else printf("\nNo numbers entered.\n");
    return 0;
}
