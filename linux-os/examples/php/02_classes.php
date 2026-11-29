<?php
// Classes, constructors and interfaces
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

interface Shape {
    public function area(): float;
}

class Circle implements Shape {
    public function __construct(private float $r) {}
    public function area(): float { return M_PI * $this->r ** 2; }
}

class Rect implements Shape {
    public function __construct(private float $w, private float $h) {}
    public function area(): float { return $this->w * $this->h; }
}

$shapes = [];
while (true) {
    $kind = strtolower(ask("Add a (c)ircle, (r)ectangle or (d)one? "));
    if ($kind === '' || $kind[0] === 'd') break;
    if ($kind[0] === 'c') $shapes[] = new Circle(askInt("Radius", 1));
    elseif ($kind[0] === 'r') $shapes[] = new Rect(askInt("Width", 2), askInt("Height", 3));
}
if (!$shapes) $shapes = [new Circle(1), new Rect(2, 3)];
foreach ($shapes as $s) printf("%-6s %8.2f\n", get_class($s), $s->area());
printf("Total: %.2f\n", array_sum(array_map(fn($s) => $s->area(), $shapes)));
