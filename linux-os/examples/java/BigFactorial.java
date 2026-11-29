import java.math.BigInteger;
import java.util.Scanner;

// BigInteger handles numbers of any size
public class BigFactorial {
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

    static BigInteger factorial(int n) {
        BigInteger result = BigInteger.ONE;
        for (int i = 2; i <= n; i++) result = result.multiply(BigInteger.valueOf(i));
        return result;
    }

    public static void main(String[] args) {
        do {
            int n = askInt("Factorial of", 30, 0, 3000);
            String digits = factorial(n).toString();
            System.out.println(n + "! = " + (digits.length() > 200 ? digits.substring(0, 100) + "..." : digits));
            System.out.println("(" + digits.length() + " digits)");
        } while (again());
    }
}
