package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
	"sort"
)

var in = bufio.NewReader(os.Stdin)

// ask prints a prompt and reads a line; it exits quietly at end of input.
func ask(prompt string) string {
	fmt.Print(prompt)
	line, err := in.ReadString('\n')
	if err != nil && line == "" {
		os.Exit(0)
	}
	return strings.TrimSpace(line)
}

// askInt asks for a number; Enter keeps the default.
func askInt(prompt string, def, lo, hi int) int {
	for {
		text := ask(fmt.Sprintf("%s [%d]: ", prompt, def))
		if text == "" {
			return def
		}
		if v, err := strconv.Atoi(text); err == nil && v >= lo && v <= hi {
			return v
		}
		fmt.Printf("Please enter a number from %d to %d.\n", lo, hi)
	}
}

func again() bool {
	return strings.HasPrefix(strings.ToLower(ask("Run again? (y/n) ")), "y")
}

// Structs, methods and sorting slices
type Planet struct {
	Name  string
	Moons int
	AU    float64
}

func (p Planet) Describe() string {
	return fmt.Sprintf("%-8s %4d moons %6.2f AU", p.Name, p.Moons, p.AU)
}

func main() {
	planets := []Planet{{"Mercury", 0, 0.39}, {"Venus", 0, 0.72}, {"Earth", 1, 1}, {"Mars", 2, 1.52}, {"Jupiter", 95, 5.2}, {"Saturn", 146, 9.58}}
	for {
		by := strings.ToLower(ask("Sort by (n)ame, (m)oons, (d)istance, or (q)uit? "))
		if by == "" || by[0] == 'q' {
			return
		}
		switch by[0] {
		case 'n':
			sort.Slice(planets, func(i, j int) bool { return planets[i].Name < planets[j].Name })
		case 'm':
			sort.Slice(planets, func(i, j int) bool { return planets[i].Moons > planets[j].Moons })
		default:
			sort.Slice(planets, func(i, j int) bool { return planets[i].AU < planets[j].AU })
		}
		for _, p := range planets {
			fmt.Println(" ", p.Describe())
		}
	}
}
