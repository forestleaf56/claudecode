using System;
using System.Collections.Generic;

// Classes, properties and interfaces: adopt pets
interface IAnimal
{
    string Name { get; }
    string Speak();
}

class Dog : IAnimal { public string Name { get; } public Dog(string n) { Name = n; } public string Speak() => "Woof!"; }
class Cat : IAnimal { public string Name { get; } public Cat(string n) { Name = n; } public string Speak() => "Meow."; }

class Program
{
    // Ask for a line; exits quietly at end of input
    static string Ask(string prompt)
    {
        Console.Write(prompt);
        string line = Console.ReadLine();
        if (line == null) Environment.Exit(0);
        return line.Trim();
    }

    static int AskInt(string prompt, int def, int lo, int hi)
    {
        while (true)
        {
            string text = Ask(prompt + " [" + def + "]: ");
            if (text == "") return def;
            int v;
            if (int.TryParse(text, out v) && v >= lo && v <= hi) return v;
            Console.WriteLine("Please enter a number from " + lo + " to " + hi + ".");
        }
    }

    static void Main()
    {
        var pets = new List<IAnimal>();
        var counts = new Dictionary<string, int> { ["dogs"] = 0, ["cats"] = 0 };
        while (true)
        {
            string kind = Ask("Adopt a (d)og, (c)at or (f)inish? ").ToLower();
            if (kind == "" || kind[0] == 'f') break;
            string name = Ask("Name: ");
            if (name == "") name = "Buddy";
            if (kind[0] == 'd') { pets.Add(new Dog(name)); counts["dogs"]++; }
            else if (kind[0] == 'c') { pets.Add(new Cat(name)); counts["cats"]++; }
        }
        foreach (var p in pets) Console.WriteLine($"{p.Name} says {p.Speak()}");
        foreach (var kv in counts) Console.WriteLine($"{kv.Key}: {kv.Value}");
    }
}
