import java.util.Scanner;

// FizzBuzz - the counting game. Take turns with the computer: say the next number,
// but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
public class FizzBuzz {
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


    static String answer(int n) {
        String s = (n % 3 == 0 ? "Fizz" : "") + (n % 5 == 0 ? "Buzz" : "");
        return s.isEmpty() ? String.valueOf(n) : s;
    }

    public static void main(String[] args) {
        do {
            int lives = askInt("How many lives", 3, 1, 9), n = 1, best = 0;
            System.out.println("I start! Type your answer when it's your turn.");
            while (lives > 0) {
                System.out.println("Computer: " + answer(n++));
                String reply = ask("You (" + "♥".repeat(lives) + "): ");
                if (reply.equalsIgnoreCase(answer(n))) best = n;
                else { lives--; System.out.println("Oops! The answer was " + answer(n) + "."); }
                n++;
            }
            System.out.println("Game over - you got as far as " + best + ".");
        } while (again());
    }
}
