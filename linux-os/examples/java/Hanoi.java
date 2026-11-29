import java.util.Scanner;

// Recursion: Towers of Hanoi
public class Hanoi {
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
        return ask("Run again? (y/n) ").toLowerCase().startsWith("y");
    }

    static long moves;

    static void hanoi(int n, char from, char to, char via, boolean show) {
        if (n == 0) return;
        hanoi(n - 1, from, via, to, show);
        moves++;
        if (show) System.out.printf("%4d. move disk %d from %c to %c%n", moves, n, from, to);
        hanoi(n - 1, via, to, from, show);
    }

    public static void main(String[] args) {
        do {
            int disks = askInt("How many disks", 3, 1, 25);
            moves = 0;
            hanoi(disks, 'A', 'C', 'B', disks <= 6);
            System.out.println("Solved " + disks + " disks in " + moves + " moves.");
        } while (again());
    }
}
