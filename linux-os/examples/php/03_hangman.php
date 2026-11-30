<?php
// Hangman - guess the secret word one letter at a time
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
    return stripos(ask("Play again? (y/n) "), 'y') === 0;
}


$words = ["elephant", "keyboard", "terminal", "rainbow", "volcano", "penguin", "galaxy", "library", "dragon", "puzzle"];
$name = ask("What's your name? ");
$round = 0;
do {
    // the word is picked from your name and the round number (so it's the same each time the program re-runs)
    $word = $words[(crc32(strtolower($name)) + $round++) % count($words)];
    $guessed = [];
    $misses = 0;
    while ($misses < 6) {
        $shown = implode(" ", array_map(fn($c) => in_array($c, $guessed) ? $c : "_", str_split($word)));
        echo "\n  $shown    misses: " . str_repeat("X", $misses) . str_repeat(".", 6 - $misses) . "   tried: " . (implode(" ", $guessed) ?: "-") . "\n";
        if (strpos($shown, "_") === false) { echo "You got it, $name!\n"; break; }
        $g = strtolower(ask("Letter (or the whole word): "));
        if (strlen($g) > 1) {
            if ($g === $word) { echo "Brilliant - you guessed the word!\n"; break; }
            $misses++;
        } elseif ($g !== "" && ctype_alpha($g) && !in_array($g, $guessed)) {
            $guessed[] = $g;
            sort($guessed);
            if (strpos($word, $g) === false) $misses++;
        }
    }
    if ($misses >= 6) echo "Out of guesses - the word was '$word'.\n";
} while (again());
