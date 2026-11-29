# Classes, attr_accessor, inheritance and modules: a robot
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

module Greeting
  def hello
    "Hi, I'm #{name}"
  end
end

class Robot
  include Greeting
  attr_accessor :name, :battery

  def initialize(name)
    @name = name
    @battery = 100
  end

  def work(hours)
    @battery = [@battery - hours * 15, 0].max
    self
  end

  def charge
    @battery = 100
  end

  def to_s
    "#{name} (#{battery}% battery)"
  end
end

class CleaningRobot < Robot
  def work(hours)
    puts "#{name} cleans for #{hours}h"
    super
  end
end

robot = CleaningRobot.new(ask("Name your robot [Vacuumo]: ").then { |n| n.empty? ? "Vacuumo" : n })
puts robot.hello
loop do
  cmd = ask("(w)ork, (c)harge, (s)tatus or (q)uit? ").downcase
  case cmd[0]
  when "w" then robot.work(ask_int("Hours", 2, 1, 24))
  when "c" then robot.charge
  when "q", nil then break
  end
  puts robot
  puts "#{robot.name} needs charging!" if robot.battery.zero?
end
