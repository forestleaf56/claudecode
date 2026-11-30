# FizzBuzz - the counting game. Take turns with the computer: say the next number,
# but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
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
  ask("Play again? (y/n) ").downcase.start_with?("y")
end


def answer(n)
  return "FizzBuzz" if (n % 15).zero?
  return "Fizz" if (n % 3).zero?
  return "Buzz" if (n % 5).zero?
  n.to_s
end

loop do
  lives = ask_int("How many lives", 3, 1, 9)
  n = 1
  best = 0
  puts "I start! Type your answer when it's your turn."
  while lives > 0
    puts "Computer: #{answer(n)}"
    n += 1
    reply = ask("You (#{'♥' * lives}): ")
    if reply.casecmp?(answer(n))
      best = n
    else
      lives -= 1
      puts "Oops! The answer was #{answer(n)}."
    end
    n += 1
  end
  puts "Game over - you got as far as #{best}."
  break unless again?
end
