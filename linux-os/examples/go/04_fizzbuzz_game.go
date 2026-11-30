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
	return strings.HasPrefix(strings.ToLower(ask("Play again? (y/n) ")), "y")
}

// FizzBuzz - the counting game. Take turns with the computer: say the next number,
// but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
func answer(n int) string {
	switch {
	case n%15 == 0:
		return "FizzBuzz"
	case n%3 == 0:
		return "Fizz"
	case n%5 == 0:
		return "Buzz"
	}
	return strconv.Itoa(n)
}

func main() {
	for {
		lives, n, best := askInt("How many lives", 3, 1, 9), 1, 0
		fmt.Println("I start! Type your answer when it's your turn.")
		for lives > 0 {
			fmt.Println("Computer:", answer(n))
			n++
			reply := ask(fmt.Sprintf("You (%s): ", strings.Repeat("♥", lives)))
			if strings.EqualFold(reply, answer(n)) {
				best = n
			} else {
				lives--
				fmt.Printf("Oops! The answer was %s.\n", answer(n))
			}
			n++
		}
		fmt.Printf("Game over - you got as far as %d.\n", best)
		if !again() {
			return
		}
	}
}
