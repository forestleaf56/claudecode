#include <stdio.h>
#include <stdlib.h>

/* The classic Fahrenheit-Celsius table */
/* Ask for a number; Enter keeps the default. Returns 0 at end of input. */
int ask_int(const char *prompt, int def, int lo, int hi, int *out) {
    char line[128];
    for (;;) {
        printf("%s [%d]: ", prompt, def);
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) return 0;
        if (line[0] == '\n') { *out = def; return 1; }
        char *end;
        long v = strtol(line, &end, 10);
        if (end != line && v >= lo && v <= hi) { *out = (int)v; return 1; }
        printf("Please enter a number from %d to %d.\n", lo, hi);
    }
}

int again(void) {
    char line[32];
    printf("Run again? (y/n) ");
    fflush(stdout);
    return fgets(line, sizeof line, stdin) && (line[0] == 'y' || line[0] == 'Y');
}

int main(void) {
    do {
        int from, to, step;
        if (!ask_int("From (F)", 0, -500, 1000, &from)) return 0;
        if (!ask_int("To (F)", 300, from, 2000, &to)) return 0;
        if (!ask_int("Step", 20, 1, 500, &step)) return 0;
        printf("%6s %8s\n", "F", "C");
        for (int f = from; f <= to; f += step) printf("%6d %8.1f\n", f, (5.0 / 9.0) * (f - 32));
    } while (again());
    return 0;
}
