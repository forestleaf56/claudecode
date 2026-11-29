using System;
using System.Linq;
using System.Collections.Generic;

// LINQ queries over collections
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

    class Movie
    {
        public string Title; public int Year; public double Rating;
        public Movie(string t, int y, double r) { Title = t; Year = y; Rating = r; }
    }

    static void Main()
    {
        var movies = new List<Movie>
        {
            new Movie("Alien", 1979, 8.5), new Movie("Arrival", 2016, 7.9), new Movie("Blade Runner", 1982, 8.1),
            new Movie("Interstellar", 2014, 8.7), new Movie("Dune", 2021, 8.0), new Movie("Solaris", 1972, 8.1),
        };
        while (true)
        {
            int minRating = AskInt("Minimum rating x10 (e.g. 81 = 8.1)", 81, 0, 100);
            var best = movies.Where(m => m.Rating * 10 >= minRating).OrderByDescending(m => m.Rating).ToList();
            foreach (var m in best) Console.WriteLine($"  {m.Title,-14} {m.Year} {m.Rating}");
            if (best.Count == 0) Console.WriteLine("  (none)");
            foreach (var g in movies.GroupBy(m => m.Year / 10 * 10).OrderBy(g => g.Key))
                Console.WriteLine($"{g.Key}s: {string.Join(", ", g.Select(m => m.Title))}");
            if (!Ask("Run again? (y/n) ").ToLower().StartsWith("y")) break;
        }
    }
}
