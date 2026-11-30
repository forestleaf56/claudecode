import java.util.Scanner;

// Tic-tac-toe against an unbeatable computer (minimax)
public class TicTacToe {
    static final Scanner IN = new Scanner(System.in);

    // Ask for a number; Enter keeps the default. Exits quietly at end of input.
    static int askInt(String prompt, int def, int lo, int hi) {
        while (true) {
            System.out.print(prompt + " [" + def + "]: ");
            if (!IN.hasNextLine()) System.exit(0);
            String line = IN.nextLine().trim();
            if (line.isEmpty()) return def;
            try {
                int v = Integer.parseInt(line);
                if (v >= lo && v <= hi) return v;
            } catch (NumberFormatException e) { }
            System.out.println("Please enter a number from " + lo + " to " + hi + ".");
        }
    }

    static String ask(String prompt) {
        System.out.print(prompt);
        if (!IN.hasNextLine()) System.exit(0);
        return IN.nextLine().trim();
    }

    static boolean again() {
        return ask("Play again? (y/n) ").toLowerCase().startsWith("y");
    }


    static final int[][] LINES = {{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}};

    static char winner(char[] b) {
        for (int[] l : LINES) if (b[l[0]] != ' ' && b[l[0]] == b[l[1]] && b[l[1]] == b[l[2]]) return b[l[0]];
        for (char c : b) if (c == ' ') return 0;
        return 'D';
    }

    // returns {score, move}
    static int[] minimax(char[] b, char player) {
        char w = winner(b);
        if (w != 0) return new int[] {w == 'O' ? 1 : w == 'X' ? -1 : 0, -1};
        int[] best = {player == 'O' ? -2 : 2, -1};
        for (int i = 0; i < 9; i++) {
            if (b[i] != ' ') continue;
            b[i] = player;
            int s = minimax(b, player == 'O' ? 'X' : 'O')[0];
            b[i] = ' ';
            if ((player == 'O' && s > best[0]) || (player == 'X' && s < best[0])) best = new int[] {s, i};
        }
        return best;
    }

    static void show(char[] b) {
        for (int r = 0; r < 3; r++) {
            StringBuilder sb = new StringBuilder(" ");
            for (int c = 0; c < 3; c++) { int i = r * 3 + c; sb.append(b[i] == ' ' ? String.valueOf(i + 1) : String.valueOf(b[i])).append(c < 2 ? " | " : ""); }
            System.out.println(sb);
            if (r < 2) System.out.println("---+---+---");
        }
    }

    public static void main(String[] args) {
        do {
            char[] board = "         ".toCharArray();
            char turn = ask("Do you want to start? (y/n) ").toLowerCase().startsWith("n") ? 'O' : 'X';
            while (winner(board) == 0) {
                if (turn == 'X') {
                    show(board);
                    int spot = askInt("Your move (1-9)", new String(board).indexOf(' ') + 1, 1, 9) - 1;
                    if (board[spot] != ' ') { System.out.println("That square is taken."); continue; }
                    board[spot] = 'X';
                } else {
                    int m = minimax(board, 'O')[1];
                    board[m] = 'O';
                    System.out.println("I play " + (m + 1) + ".");
                }
                turn = turn == 'X' ? 'O' : 'X';
            }
            show(board);
            char w = winner(board);
            System.out.println(w == 'D' ? "It's a draw!" : w == 'X' ? "You win!?" : "I win!");
        } while (again());
    }
}
