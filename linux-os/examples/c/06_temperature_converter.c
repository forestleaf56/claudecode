#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

/* Temperature converter: type a temperature like 72F, 21.5C or 300K */
int main(void) {
    char line[64];
    printf("Type a temperature with its unit, like 72F, 21.5C or 300K (empty line to quit).\n");
    for (;;) {
        printf("Temperature: ");
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin) || line[0] == '\n') return 0;
        char *end;
        double v = strtod(line, &end);
        while (*end == ' ' || *end == '\xc2' || *end == '\xb0') end++;  /* allow "72 F" and "72°F" */
        char unit = toupper((unsigned char)*end);
        if (end == line || (unit != 'C' && unit != 'F' && unit != 'K')) { printf("Please type a number followed by C, F or K.\n"); continue; }
        double c = unit == 'C' ? v : unit == 'F' ? (v - 32) * 5 / 9 : v - 273.15;
        if (c < -273.15) { printf("That's colder than absolute zero!\n"); continue; }
        printf("  %.2f C  =  %.2f F  =  %.2f K\n", c, c * 9 / 5 + 32, c + 273.15);
        if (c >= 100) printf("  Water boils!\n");
        else if (c <= 0) printf("  Water freezes!\n");
    }
}
