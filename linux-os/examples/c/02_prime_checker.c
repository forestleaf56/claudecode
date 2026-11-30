#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>

/* Prime checker: type numbers to find out if they are prime, and their factors */
bool is_prime(long n) {
    if (n < 2) return false;
    for (long d = 2; d * d <= n; d++)
        if (n % d == 0) return false;
    return true;
}

int main(void) {
    char line[64];
    printf("Type a number to check (empty line to quit).\n");
    for (;;) {
        printf("Number: ");
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin) || line[0] == '\n') return 0;
        char *end;
        long n = strtol(line, &end, 10);
        if (end == line || n < 1) { printf("Please type a positive whole number.\n"); continue; }
        if (is_prime(n)) { printf("%ld is prime!\n", n); continue; }
        if (n == 1) { printf("1 is not prime (by definition).\n"); continue; }
        printf("%ld is not prime: %ld =", n, n);
        long m = n;
        const char *sep = " ";
        for (long d = 2; d * d <= m; d++)
            while (m % d == 0) { printf("%s%ld", sep, d); sep = " x "; m /= d; }
        if (m > 1) printf("%s%ld", sep, m);
        printf("\n");
    }
}
