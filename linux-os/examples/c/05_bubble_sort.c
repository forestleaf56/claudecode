#include <stdio.h>
#include <stdlib.h>

/* Bubble sort numbers you type */
void bubble_sort(int a[], int n) {
    for (int i = 0; i < n - 1; i++)
        for (int j = 0; j < n - i - 1; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j];
                a[j] = a[j + 1];
                a[j + 1] = t;
            }
}

int main(void) {
    char line[512];
    for (;;) {
        int data[100], n = 0, used;
        printf("Numbers to sort (empty line to quit): ");
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin) || line[0] == '\n') return 0;
        for (char *p = line; n < 100 && sscanf(p, "%d%n", &data[n], &used) == 1; p += used) n++;
        bubble_sort(data, n);
        printf("sorted:");
        for (int i = 0; i < n; i++) printf(" %d", data[i]);
        printf("\n");
    }
}
