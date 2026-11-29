// Kotlin basics: string templates, when, ranges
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

fun again() = ask("Run again? (y/n) ").lowercase().startsWith("y")

fun describe(n: Int): String = when {
    n % 15 == 0 -> "FizzBuzz"
    n % 3 == 0 -> "Fizz"
    n % 5 == 0 -> "Buzz"
    else -> n.toString()
}

fun main() {
    val name = ask("Your name? ").ifEmpty { "Kotlin fan" }
    println("Hello, $name! Your name has ${name.length} letters.")
    do {
        for (i in 1..askInt("Count up to", 15, 1, 1000)) println(describe(i))
    } while (again())
}
