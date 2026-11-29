package main

import (
	"bufio"
	"fmt"
	"os"
	"errors"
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

// Maps, multiple return values and errors: a little shop
var stock = map[string]int{"apple": 5, "pear": 2, "plum": 12}

func buy(item string, qty int) (int, error) {
	have, ok := stock[item]
	if !ok {
		return 0, fmt.Errorf("we don't sell %q", item)
	}
	if have < qty {
		return have, errors.New("not enough " + item + "s in stock")
	}
	stock[item] -= qty
	return stock[item], nil
}

func main() {
	for {
		fmt.Println("In stock:", stock)
		item := strings.ToLower(ask("What would you like to buy (empty to leave)? "))
		if item == "" {
			fmt.Println("Thanks for shopping!")
			return
		}
		qty := askInt("How many", 1, 1, 100)
		left, err := buy(item, qty)
		if err != nil {
			fmt.Println("error:", err)
			continue
		}
		fmt.Printf("bought %d %s, %d left\n", qty, item, left)
	}
}
