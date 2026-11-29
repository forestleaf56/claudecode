# FizzBuzz, Ruby style
# Ask for a line; exits quietly at end of input
def ask(prompt)
  print prompt
  $stdout.flush
  line = gets
  exit if line.nil?
  line.strip
end

def ask_int(prompt, default, lo = 1, hi = 1_000_000)
  loop do
    text = ask("#{prompt} [#{default}]: ")
    return default if text.empty?
    return text.to_i if text =~ /\A-?\d+\z/ && text.to_i.between?(lo, hi)
    puts "Please enter a number from #{lo} to #{hi}."
  end
end

def again?
  ask("Run again? (y/n) ").downcase.start_with?("y")
end

loop do
  (1..ask_int("Count up to", 20, 1, 1000)).each do |i|
    out = ""
    out += "Fizz" if (i % 3).zero?
    out += "Buzz" if (i % 5).zero?
    puts out.empty? ? i : out
  end
  break unless again?
end
