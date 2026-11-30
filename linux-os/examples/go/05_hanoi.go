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

// Towers of Hanoi - YOU solve it! Move all disks from A to C, never a bigger disk on a smaller one.
var pegs [3][]int
var n int

func draw() {
	for level := n - 1; level >= 0; level-- {
		for _, p := range pegs {
			d := 0
			if level < len(p) {
				d = p[level]
			}
			pad := strings.Repeat(" ", n-d)
			if d > 0 {
				fmt.Print(pad + "[" + strings.Repeat("=", 2*d-1) + "]" + pad + "  ")
			} else {
				fmt.Print(pad + "|" + pad + "  ")
			}
		}
		fmt.Println()
	}
	fmt.Println(strings.Repeat(strings.Repeat("-", 2*n+1)+"  ", 3))
	for _, c := range "ABC" {
		fmt.Print(strings.Repeat(" ", n) + string(c) + strings.Repeat(" ", n) + "  ")
	}
	fmt.Println()
}

func where(disk int) int {
	for p := 0; p < 3; p++ {
		for _, d := range pegs[p] {
			if d == disk {
				return p
			}
		}
	}
	return -1
}

// best next move to get disks 1..k onto target
func hint(k, target int) (int, int, bool) {
	if k == 0 {
		return 0, 0, false
	}
	src := where(k)
	if src == target {
		return hint(k-1, target)
	}
	if f, t, ok := hint(k-1, 3-src-target); ok {
		return f, t, true
	}
	return src, target, true
}

func main() {
	for {
		n = askInt("How many disks", 3, 1, 8)
		pegs = [3][]int{{}, {}, {}}
		for d := n; d >= 1; d-- {
			pegs[0] = append(pegs[0], d)
		}
		moves, quit := 0, false
		fmt.Println("Type a move like AC (from A to C), h for a hint or q to give up.")
		for len(pegs[2]) < n {
			draw()
			cmd := strings.ToUpper(strings.ReplaceAll(ask(fmt.Sprintf("Move %d: ", moves+1)), " ", ""))
			if cmd == "Q" {
				quit = true
				break
			}
			if cmd == "H" {
				f, t, _ := hint(n, 2)
				fmt.Printf("Hint: move the top disk from %c to %c\n", 'A'+f, 'A'+t)
				continue
			}
			if len(cmd) != 2 || !strings.ContainsRune("ABC", rune(cmd[0])) || !strings.ContainsRune("ABC", rune(cmd[1])) || cmd[0] == cmd[1] {
				fmt.Println("Type two peg letters, like AC.")
				continue
			}
			f, t := int(cmd[0]-'A'), int(cmd[1]-'A')
			if len(pegs[f]) == 0 {
				fmt.Printf("Peg %c is empty!\n", cmd[0])
			} else if len(pegs[t]) > 0 && pegs[t][len(pegs[t])-1] < pegs[f][len(pegs[f])-1] {
				fmt.Println("You can't put a bigger disk on a smaller one!")
			} else {
				pegs[t] = append(pegs[t], pegs[f][len(pegs[f])-1])
				pegs[f] = pegs[f][:len(pegs[f])-1]
				moves++
			}
		}
		if !quit {
			draw()
			best := 1<<n - 1
			if moves == best {
				fmt.Printf("Solved in %d moves! Perfect - that's the minimum!\n", moves)
			} else {
				fmt.Printf("Solved in %d moves! (The minimum is %d.)\n", moves, best)
			}
		}
		if !again() {
			return
		}
	}
}
