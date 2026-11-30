#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Think of a number - the computer guesses it with as few questions as possible (binary search) */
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



int main(void) {
    char line[64];
    printf("What's your name? ");
    fflush(stdout);
    if (!fgets(line, sizeof line, stdin)) return 0;
    line[strcspn(line, "\n")] = '\0';
    printf("Hi %s! Think of a whole number and I'll guess it.\n", line[0] ? line : "there");
    do {
        int top;
        if (!ask_int("Your number is between 1 and", 100, 2, 1000000, &top)) return 0;
        int lo = 1, hi = top, tries = 0, found = 0;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            tries++;
            printf("Is it %d? (h = higher, l = lower, c = correct) ", mid);
            fflush(stdout);
            if (!fgets(line, sizeof line, stdin)) return 0;
            if (line[0] == 'c' || line[0] == 'C') { found = 1; break; }
            if (line[0] == 'h' || line[0] == 'H') lo = mid + 1;
            else if (line[0] == 'l' || line[0] == 'L') hi = mid - 1;
            else { printf("Please answer h, l or c.\n"); tries--; }
        }
        if (found) printf("Got it in %d tries!\n", tries);
        else printf("Hmm, your answers don't add up - did you change your number?\n");
    } while (again());
    return 0;
}
