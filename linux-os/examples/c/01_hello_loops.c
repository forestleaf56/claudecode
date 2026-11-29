#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Loops, functions and printf formatting */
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

int square(int x) {
    return x * x;
}

int main(void) {
    char name[64];
    printf("What's your name? ");
    fflush(stdout);
    if (!fgets(name, sizeof name, stdin)) return 0;
    name[strcspn(name, "\n")] = '\0';
    printf("Hello, %s!\n", name[0] ? name : "stranger");
    do {
        int n, start;
        if (!ask_int("Show squares up to", 5, 1, 30, &n)) return 0;
        for (int i = 1; i <= n; i++) printf("%2d squared is %4d\n", i, square(i));
        if (!ask_int("Countdown from", 10, 1, 100, &start)) return 0;
        for (int t = start; t > 0; t -= 3) printf("%d ", t);
        printf("\nLiftoff!\n");
    } while (again());
    return 0;
}
