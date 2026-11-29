# Ruby basics: strings, arrays, hashes and blocks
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

name = ask("What's your name? ")
puts "Hello, #{name.empty? ? 'Rubyist' : name}!"
foods = []
loop do
  food = ask("Name a favourite food (empty when done): ")
  break if food.empty?
  foods << food
end
foods = %w[pizza sushi tacos] if foods.empty?
foods.each_with_index { |f, i| puts "#{i + 1}. #{f.capitalize}" }
puts "Longest: #{foods.max_by(&:length)}"
puts "Letters: #{foods.join.length}, sorted: #{foods.sort.join(', ')}"
