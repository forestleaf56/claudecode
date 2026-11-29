#include <stdio.h>
#include <stdlib.h>

/* Pointers: swap two values and walk an array */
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

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    do {
        int x, y;
        if (!ask_int("First number", 1, -100000, 100000, &x)) return 0;
        if (!ask_int("Second number", 2, -100000, 100000, &y)) return 0;
        int *px = &x, *py = &y;
        printf("before: x=%d y=%d (x lives at %p)\n", x, y, (void *)px);
        swap(px, py);
        printf("after:  x=%d y=%d\n", x, y);
        int nums[] = {x, y, x + y, x * y};
        int total = 0;
        for (int *p = nums; p < nums + 4; p++) total += *p;
        printf("walking {x, y, x+y, x*y} with a pointer: sum = %d\n", total);
    } while (again());
    return 0;
}
