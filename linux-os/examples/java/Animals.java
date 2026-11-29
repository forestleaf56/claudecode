import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

// Interfaces, abstract classes and polymorphism: adopt some pets
public class Animals {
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

    interface Speaker { String speak(); }

    static abstract class Animal implements Speaker {
        protected final String name;
        Animal(String name) { this.name = name; }
        public String toString() { return name + " the " + getClass().getSimpleName() + " says " + speak(); }
    }

    static class Dog extends Animal { Dog(String n) { super(n); } public String speak() { return "Woof!"; } }
    static class Cat extends Animal { Cat(String n) { super(n); } public String speak() { return "Meow."; } }
    static class Cow extends Animal { Cow(String n) { super(n); } public String speak() { return "Moo!"; } }

    public static void main(String[] args) {
        List<Animal> pets = new ArrayList<>();
        while (true) {
            String kind = ask("Adopt a (d)og, (c)at, co(w), or (f)inish? ").toLowerCase();
            if (kind.isEmpty() || kind.startsWith("f")) break;
            String name = ask("Name: ");
            if (name.isEmpty()) name = "Buddy";
            switch (kind.charAt(0)) {
                case 'd': pets.add(new Dog(name)); break;
                case 'c': pets.add(new Cat(name)); break;
                case 'w': pets.add(new Cow(name)); break;
                default: System.out.println("Unknown animal.");
            }
        }
        if (pets.isEmpty()) System.out.println("No pets adopted.");
        for (Animal a : pets) System.out.println(a);
    }
}
