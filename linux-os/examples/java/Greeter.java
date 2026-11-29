import java.util.Scanner;

// Reads input with Scanner
public class Greeter {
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

    public static void main(String[] args) {
        String name = ask("What's your name? ");
        int year = askInt("What year were you born", 2000, 1900, java.time.Year.now().getValue());
        int age = java.time.Year.now().getValue() - year;
        System.out.printf("Hello, %s! You turn %d this year.%n", name.isEmpty() ? "stranger" : name, age);
    }
}
