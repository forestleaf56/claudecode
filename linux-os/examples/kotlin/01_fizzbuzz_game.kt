// FizzBuzz - the counting game. Take turns with the computer: say the next number,
// but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
// Ask for a line; exits quietly at end of input
fun ask(prompt: String): String {
    print(prompt)
    System.out.flush()
    return readLine()?.trim() ?: kotlin.system.exitProcess(0)
}

fun askInt(prompt: String, default: Int, lo: Int = 1, hi: Int = 1_000_000): Int {
    while (true) {
        val text = ask("$prompt [$default]: ")
        if (text.isEmpty()) return default
        val v = text.toIntOrNull()
        if (v != null && v in lo..hi) return v
        println("Please enter a number from $lo to $hi.")
    }
}

fun again() = ask("Play again? (y/n) ").lowercase().startsWith("y")


fun answer(n: Int): String = when {
    n % 15 == 0 -> "FizzBuzz"
    n % 3 == 0 -> "Fizz"
    n % 5 == 0 -> "Buzz"
    else -> n.toString()
}

fun main() {
    do {
        var lives = askInt("How many lives", 3, 1, 9)
        var n = 1
        var best = 0
        println("I start! Type your answer when it's your turn.")
        while (lives > 0) {
            println("Computer: ${answer(n++)}")
            val reply = ask("You (${"♥".repeat(lives)}): ")
            if (reply.equals(answer(n), ignoreCase = true)) best = n
            else { lives--; println("Oops! The answer was ${answer(n)}.") }
            n++
        }
        println("Game over - you got as far as $best.")
    } while (again())
}
