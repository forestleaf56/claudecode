// Structs, enums and switch: plan your week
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

enum Weather {
    case sunny, cloudy, rainy(mm: Int)
}

struct Day {
    let name: String
    let weather: Weather

    func describe() -> String {
        switch weather {
        case .sunny: return "\(name): sunny, wear sunglasses"
        case .cloudy: return "\(name): cloudy, perfect for Cirrus"
        case .rainy(let mm) where mm > 10: return "\(name): heavy rain (\(mm) mm), stay inside"
        case .rainy(let mm): return "\(name): light rain (\(mm) mm), take an umbrella"
        }
    }
}

var week: [Day] = []
for name in ["Mon", "Tue", "Wed"] {
    let w = ask("\(name) weather: (s)unny, (c)loudy or (r)ainy? ").lowercased()
    switch w.first {
    case "r": week.append(Day(name: name, weather: .rainy(mm: askInt("How many mm of rain", 5, 0, 500))))
    case "c": week.append(Day(name: name, weather: .cloudy))
    default: week.append(Day(name: name, weather: .sunny))
    }
}
for d in week {
    print(d.describe())
}
