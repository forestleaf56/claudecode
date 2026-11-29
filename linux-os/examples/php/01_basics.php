<?php
// PHP basics: arrays, loops and string interpolation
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

$scores = [];
while (true) {
    $name = ask("Player name (empty when done): ");
    if ($name === '') break;
    $scores[$name] = askInt("Score for $name", 50, 0, 100);
}
if (!$scores) $scores = ["Ada" => 92, "Linus" => 87, "Grace" => 99];
arsort($scores);
foreach ($scores as $who => $score) {
    printf("%-10s %3d %s\n", $who, $score, str_repeat('*', intdiv($score, 10)));
}
echo "Average: " . round(array_sum($scores) / count($scores), 1) . "\n";
