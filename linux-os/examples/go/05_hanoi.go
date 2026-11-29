package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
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

// Recursion: Towers of Hanoi
func hanoi(n int, from, to, via string, moves *int, show bool) {
	if n == 0 {
		return
	}
	hanoi(n-1, from, via, to, moves, show)
	*moves++
	if show {
		fmt.Printf("%4d. move disk %d from %s to %s\n", *moves, n, from, to)
	}
	hanoi(n-1, via, to, from, moves, show)
}

func main() {
	for {
		disks := askInt("How many disks", 3, 1, 25)
		moves := 0
		hanoi(disks, "A", "C", "B", &moves, disks <= 6)
		fmt.Printf("Solved %d disks in %d moves.\n", disks, moves)
		if !again() {
			return
		}
	}
}
