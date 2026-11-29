#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>

/* Print primes with trial division */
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

bool is_prime(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0) return false;
    return true;
}

int main(void) {
    do {
        int limit, count = 0;
        if (!ask_int("Primes below", 100, 3, 100000, &limit)) return 0;
        for (int n = 2; n < limit; n++) {
            if (is_prime(n)) {
                if (count < 200) printf("%6d%s", n, (count + 1) % 10 == 0 ? "\n" : "");
                count++;
            }
        }
        printf("\n%d primes below %d\n", count, limit);
    } while (again());
    return 0;
}
