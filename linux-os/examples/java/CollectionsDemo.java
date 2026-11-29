import java.util.*;
import java.util.stream.*;

// Lists, maps and streams on words you type
public class CollectionsDemo {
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
        do {
            String line = ask("Type some words [banana apple cherry date apple]: ");
            if (line.isEmpty()) line = "banana apple cherry date apple";
            List<String> words = new ArrayList<>(Arrays.asList(line.toLowerCase().split("\\s+")));
            Collections.sort(words);
            System.out.println("Sorted: " + words);
            Map<String, Long> counts = words.stream().collect(Collectors.groupingBy(w -> w, TreeMap::new, Collectors.counting()));
            System.out.println("Counts: " + counts);
            int min = askInt("Show words longer than", 4, 0, 50);
            String longOnes = words.stream().distinct().filter(w -> w.length() > min).map(String::toUpperCase).collect(Collectors.joining(", "));
            System.out.println("Long words: " + (longOnes.isEmpty() ? "none" : longOnes));
        } while (again());
    }
}
