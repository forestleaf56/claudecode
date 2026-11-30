#include <stdio.h>
#include <stdlib.h>

/* Tic-tac-toe against the computer. The board is passed around with pointers. */
static const int LINES[8][3] = {{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}};

char winner(const char *b) {
    for (int i = 0; i < 8; i++) {
        const int *l = LINES[i];
        if (b[l[0]] != ' ' && b[l[0]] == b[l[1]] && b[l[1]] == b[l[2]]) return b[l[0]];
    }
    for (int i = 0; i < 9; i++) if (b[i] == ' ') return 0;
    return 'D';
}

/* minimax: returns the score for 'O'; *move receives the best square */
int minimax(char *b, char player, int *move) {
    char w = winner(b);
    if (w) return w == 'O' ? 1 : w == 'X' ? -1 : 0;
    int best = player == 'O' ? -2 : 2;
    for (int i = 0; i < 9; i++) {
        if (b[i] != ' ') continue;
        b[i] = player;
        int dummy, s = minimax(b, player == 'O' ? 'X' : 'O', &dummy);
        b[i] = ' ';
        if ((player == 'O' && s > best) || (player == 'X' && s < best)) { best = s; *move = i; }
    }
    return best;
}

void show(const char *b) {
    for (int r = 0; r < 3; r++) {
        printf(" %c | %c | %c\n", b[r*3] == ' ' ? '1' + r*3 : b[r*3], b[r*3+1] == ' ' ? '2' + r*3 : b[r*3+1], b[r*3+2] == ' ' ? '3' + r*3 : b[r*3+2]);
        if (r < 2) printf("---+---+---\n");
    }
}

int main(void) {
    char line[32];
    for (;;) {
        char board[9];
        for (int i = 0; i < 9; i++) board[i] = ' ';
        printf("Do you want to start? (y/n) ");
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) return 0;
        char turn = (line[0] == 'n' || line[0] == 'N') ? 'O' : 'X';
        while (!winner(board)) {
            if (turn == 'X') {
                show(board);
                printf("Your move (1-9): ");
                fflush(stdout);
                if (!fgets(line, sizeof line, stdin)) return 0;
                int spot = atoi(line) - 1;
                if (spot < 0 || spot > 8 || board[spot] != ' ') { printf("Pick a free square from 1 to 9.\n"); continue; }
                board[spot] = 'X';
            } else {
                int move = 0;
                minimax(board, 'O', &move);
                board[move] = 'O';
                printf("I play %d.\n", move + 1);
            }
            turn = turn == 'X' ? 'O' : 'X';
        }
        show(board);
        char w = winner(board);
        printf("%s\n", w == 'D' ? "It's a draw!" : w == 'X' ? "You win!?" : "I win!");
        printf("Play again? (y/n) ");
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin) || (line[0] != 'y' && line[0] != 'Y')) return 0;
    }
}
