// Data classes and collection functions: a scoreboard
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

data class Player(val name: String, val score: Int, val level: Int)

fun main() {
    val players = mutableListOf(Player("Ada", 1200, 7), Player("Bob", 950, 5))
    while (true) {
        val name = ask("New player name (empty when done): ")
        if (name.isEmpty()) break
        players += Player(name, askInt("Score", 1000, 0, 100000), askInt("Level", 1, 1, 99))
    }
    println("Top player: ${players.maxByOrNull { it.score }}")
    players.sortedByDescending { it.level }.forEach { println("${it.name}: level ${it.level}, ${it.score} points") }
    println("Total score: ${players.sumOf { it.score }}")
}
