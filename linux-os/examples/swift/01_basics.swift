// Swift basics: arrays, dictionaries and string interpolation
import Foundation

// Ask for a line; exits quietly at end of input
func ask(_ prompt: String) -> String {
    print(prompt, terminator: "")
    guard let line = readLine() else { exit(0) }
    return line.trimmingCharacters(in: .whitespaces)
}

func askInt(_ prompt: String, _ def: Int, _ lo: Int = 1, _ hi: Int = 1_000_000) -> Int {
    while true {
        let text = ask("\(prompt) [\(def)]: ")
        if text.isEmpty { return def }
        if let v = Int(text), v >= lo, v <= hi { return v }
        print("Please enter a number from \(lo) to \(hi).")
    }
}

var scores: [String: Int] = ["Ada": 92, "Tim": 85]
while true {
    let name = ask("Player name (empty when done): ")
    if name.isEmpty { break }
    scores[name] = askInt("Score for \(name)", 50, 0, 100)
}
for (who, score) in scores.sorted(by: { $0.value > $1.value }) {
    print("\(who): \(score)")
}
let n = askInt("Squares up to", 5, 1, 30)
for i in 1...n {
    print("\(i) squared is \(i * i)")
}
