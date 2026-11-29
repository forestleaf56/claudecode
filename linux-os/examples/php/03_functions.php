<?php
// Functions, closures and array helpers
// Ask for a line; exits quietly at end of input
function ask(string $prompt): string {
    echo $prompt;
    $line = fgets(STDIN);
    if ($line === false) exit(0);
    return trim($line);
}

function askInt(string $prompt, int $default, int $lo = 1, int $hi = 1000000): int {
    while (true) {
        $text = ask("$prompt [$default]: ");
        if ($text === '') return $default;
        if (preg_match('/^-?\d+$/', $text) && (int)$text >= $lo && (int)$text <= $hi) return (int)$text;
        echo "Please enter a number from $lo to $hi.\n";
    }
}

function again(): bool {
    return stripos(ask("Run again? (y/n) "), 'y') === 0;
}

function fibonacci(int $n): array {
    $seq = [0, 1];
    for ($i = 2; $i < $n; $i++) $seq[] = $seq[$i - 1] + $seq[$i - 2];
    return array_slice($seq, 0, $n);
}

do {
    $fib = fibonacci(askInt("How many Fibonacci numbers", 12, 1, 80));
    echo implode(", ", $fib) . "\n";
    echo "Even ones: " . implode(", ", array_filter($fib, fn($x) => $x % 2 === 0)) . "\n";
    $words = explode(" ", ask("Type a sentence: ") ?: "the cloud is a computer somewhere else");
    usort($words, fn($a, $b) => strlen($b) - strlen($a));
    echo "Longest word: " . $words[0] . "\n";
} while (again());
