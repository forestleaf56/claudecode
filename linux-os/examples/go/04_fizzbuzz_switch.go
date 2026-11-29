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

func main() {
	for {
		n := askInt("Count up to", 15, 1, 1000)
		for i := 1; i <= n; i++ {
			switch {
			case i%15 == 0:
				fmt.Println("FizzBuzz")
			case i%3 == 0:
				fmt.Println("Fizz")
			case i%5 == 0:
				fmt.Println("Buzz")
			default:
				fmt.Println(i)
			}
		}
		if !again() {
			return
		}
	}
}
