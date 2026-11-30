#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

/* Towers of Hanoi - YOU solve it! Move all disks from A to C, one at a time,
   never putting a bigger disk on a smaller one. */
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
    printf("Play again? (y/n) ");
    fflush(stdout);
    return fgets(line, sizeof line, stdin) && (line[0] == 'y' || line[0] == 'Y');
}


int peg[3][16], cnt[3], n;

void draw(void) {
    for (int level = n - 1; level >= 0; level--) {
        for (int p = 0; p < 3; p++) {
            int d = level < cnt[p] ? peg[p][level] : 0;
            for (int i = 0; i < n - d; i++) putchar(' ');
            if (d) { putchar('['); for (int i = 0; i < 2 * d - 1; i++) putchar('='); putchar(']'); }
            else putchar('|');
            for (int i = 0; i < n - d; i++) putchar(' ');
            printf("  ");
        }
        putchar('\n');
    }
    for (int p = 0; p < 3; p++) { for (int i = 0; i < 2 * n + 1; i++) putchar('-'); printf("  "); }
    putchar('\n');
    for (int p = 0; p < 3; p++) printf("%*c%*s  ", n + 1, 'A' + p, n, "");
    putchar('\n');
}

int where(int disk) {
    for (int p = 0; p < 3; p++) for (int i = 0; i < cnt[p]; i++) if (peg[p][i] == disk) return p;
    return -1;
}

/* best next move to get disks 1..k onto target; returns 0 if already there */
int hint(int k, int target, int *from, int *to) {
    if (k == 0) return 0;
    int src = where(k);
    if (src == target) return hint(k - 1, target, from, to);
    int other = 3 - src - target;
    if (hint(k - 1, other, from, to)) return 1;
    *from = src; *to = target; return 1;
}

int main(void) {
    char line[64];
    do {
        if (!ask_int("How many disks", 3, 1, 8, &n)) return 0;
        cnt[0] = n; cnt[1] = cnt[2] = 0;
        for (int i = 0; i < n; i++) peg[0][i] = n - i;
        int moves = 0, quit = 0;
        printf("Type a move like AC (from A to C), h for a hint or q to give up.\n");
        while (cnt[2] < n) {
            draw();
            printf("Move %d: ", moves + 1);
            fflush(stdout);
            if (!fgets(line, sizeof line, stdin)) return 0;
            char a = toupper((unsigned char)line[0]), b = toupper((unsigned char)line[1]);
            if (b == ' ') b = toupper((unsigned char)line[2]);
            if (a == 'Q') { quit = 1; break; }
            if (a == 'H') {
                int f, t;
                if (hint(n, 2, &f, &t)) printf("Hint: move the top disk from %c to %c\n", 'A' + f, 'A' + t);
                continue;
            }
            if (a < 'A' || a > 'C' || b < 'A' || b > 'C' || a == b) { printf("Type two peg letters, like AC.\n"); continue; }
            int f = a - 'A', t = b - 'A';
            if (!cnt[f]) printf("Peg %c is empty!\n", a);
            else if (cnt[t] && peg[t][cnt[t] - 1] < peg[f][cnt[f] - 1]) printf("You can't put a bigger disk on a smaller one!\n");
            else { peg[t][cnt[t]++] = peg[f][--cnt[f]]; moves++; }
        }
        if (!quit) {
            draw();
            int best = (1 << n) - 1;
            if (moves == best) printf("Solved in %d moves! Perfect - that's the minimum!\n", moves);
            else printf("Solved in %d moves! (The minimum is %d.)\n", moves, best);
        }
    } while (again());
    return 0;
}
