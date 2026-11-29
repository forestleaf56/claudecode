#include <stdio.h>
#include <stdlib.h>

/* Recursion: Towers of Hanoi */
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

long moves = 0;

void hanoi(int n, char from, char to, char via, int show) {
    if (n == 0) return;
    hanoi(n - 1, from, via, to, show);
    moves++;
    if (show) printf("%4ld. move disk %d from %c to %c\n", moves, n, from, to);
    hanoi(n - 1, via, to, from, show);
}

int main(void) {
    do {
        int disks;
        if (!ask_int("How many disks", 3, 1, 20, &disks)) return 0;
        moves = 0;
        hanoi(disks, 'A', 'C', 'B', disks <= 6);
        printf("Solved %d disks in %ld moves.\n", disks, moves);
    } while (again());
    return 0;
}
