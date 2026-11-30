import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

// Towers of Hanoi - YOU solve it! Move all disks from A to C, never a bigger disk on a smaller one.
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
        return ask("Play again? (y/n) ").toLowerCase().startsWith("y");
    }


    static List<List<Integer>> pegs = new ArrayList<>();
    static int n;

    static void draw() {
        StringBuilder sb = new StringBuilder();
        for (int level = n - 1; level >= 0; level--) {
            for (List<Integer> p : pegs) {
                int d = level < p.size() ? p.get(level) : 0;
                String pad = " ".repeat(n - d);
                sb.append(pad).append(d > 0 ? "[" + "=".repeat(2 * d - 1) + "]" : "|").append(pad).append("  ");
            }
            sb.append('\n');
        }
        for (int i = 0; i < 3; i++) sb.append("-".repeat(2 * n + 1)).append("  ");
        sb.append('\n');
        for (char c : "ABC".toCharArray()) sb.append(" ".repeat(n)).append(c).append(" ".repeat(n)).append("  ");
        System.out.println(sb);
    }

    static int where(int disk) {
        for (int p = 0; p < 3; p++) if (pegs.get(p).contains(disk)) return p;
        return -1;
    }

    // best next move to get disks 1..k onto target: {from, to}, or null if already there
    static int[] hint(int k, int target) {
        if (k == 0) return null;
        int src = where(k);
        if (src == target) return hint(k - 1, target);
        int[] h = hint(k - 1, 3 - src - target);
        return h != null ? h : new int[] {src, target};
    }

    public static void main(String[] args) {
        do {
            n = askInt("How many disks", 3, 1, 8);
            pegs.clear();
            for (int i = 0; i < 3; i++) pegs.add(new ArrayList<>());
            for (int d = n; d >= 1; d--) pegs.get(0).add(d);
            int moves = 0;
            boolean quit = false;
            System.out.println("Type a move like AC (from A to C), h for a hint or q to give up.");
            while (pegs.get(2).size() < n) {
                draw();
                String cmd = ask("Move " + (moves + 1) + ": ").toUpperCase().replaceAll("\\s|TO", "");
                if (cmd.equals("Q")) { quit = true; break; }
                if (cmd.equals("H")) {
                    int[] h = hint(n, 2);
                    System.out.println("Hint: move the top disk from " + (char) ('A' + h[0]) + " to " + (char) ('A' + h[1]));
                    continue;
                }
                if (cmd.length() != 2 || "ABC".indexOf(cmd.charAt(0)) < 0 || "ABC".indexOf(cmd.charAt(1)) < 0 || cmd.charAt(0) == cmd.charAt(1)) {
                    System.out.println("Type two peg letters, like AC.");
                    continue;
                }
                List<Integer> from = pegs.get(cmd.charAt(0) - 'A'), to = pegs.get(cmd.charAt(1) - 'A');
                if (from.isEmpty()) System.out.println("Peg " + cmd.charAt(0) + " is empty!");
                else if (!to.isEmpty() && to.get(to.size() - 1) < from.get(from.size() - 1)) System.out.println("You can't put a bigger disk on a smaller one!");
                else { to.add(from.remove(from.size() - 1)); moves++; }
            }
            if (!quit) {
                draw();
                int best = (1 << n) - 1;
                System.out.println("Solved in " + moves + " moves! " + (moves == best ? "Perfect - that's the minimum!" : "(The minimum is " + best + ".)"));
            }
        } while (again());
    }
}
