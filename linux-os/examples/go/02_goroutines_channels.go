package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"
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

// Goroutines run concurrently; channels pass results back
func worker(id int, jobs <-chan int, results chan<- string, wg *sync.WaitGroup) {
	defer wg.Done()
	for n := range jobs {
		time.Sleep(time.Duration(n) * 10 * time.Millisecond)
		results <- fmt.Sprintf("worker %d squared %d = %d", id, n, n*n)
	}
}

func main() {
	for {
		workers := askInt("How many workers", 3, 1, 10)
		count := askInt("How many jobs", 6, 1, 50)
		jobs := make(chan int, count)
		results := make(chan string, count)
		var wg sync.WaitGroup
		start := time.Now()
		for w := 1; w <= workers; w++ {
			wg.Add(1)
			go worker(w, jobs, results, &wg)
		}
		for n := 1; n <= count; n++ {
			jobs <- n
		}
		close(jobs)
		wg.Wait()
		close(results)
		for r := range results {
			fmt.Println(r)
		}
		fmt.Printf("%d jobs done by %d workers in %v\n", count, workers, time.Since(start).Round(time.Millisecond))
		if !again() {
			return
		}
	}
}
