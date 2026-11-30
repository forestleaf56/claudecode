-- FizzBuzz - the counting game. Take turns with the computer: say the next number,
-- but Fizz for multiples of 3, Buzz for 5 and FizzBuzz for both.
-- Ask for a line; exits quietly at end of input
local function ask(prompt)
  io.write(prompt)
  io.flush()
  local line = io.read("l")
  if line == nil then os.exit(0) end
  return (line:gsub("^%s+", ""):gsub("%s+$", ""))
end

local function ask_int(prompt, default, lo, hi)
  while true do
    local text = ask(prompt .. " [" .. default .. "]: ")
    if text == "" then return default end
    local v = tonumber(text)
    if v and v == math.floor(v) and v >= lo and v <= hi then return math.floor(v) end
    print("Please enter a number from " .. lo .. " to " .. hi .. ".")
  end
end

local function again()
  return ask("Play again? (y/n) "):lower():sub(1, 1) == "y"
end


local function answer(n)
  if n % 15 == 0 then return "FizzBuzz" end
  if n % 3 == 0 then return "Fizz" end
  if n % 5 == 0 then return "Buzz" end
  return tostring(n)
end

repeat
  local lives, n, best = ask_int("How many lives", 3, 1, 9), 1, 0
  print("I start! Type your answer when it's your turn.")
  while lives > 0 do
    print("Computer: " .. answer(n))
    n = n + 1
    local reply = ask("You (" .. string.rep("<3 ", lives) .. "): ")
    if reply:lower() == answer(n):lower() then
      best = n
    else
      lives = lives - 1
      print("Oops! The answer was " .. answer(n) .. ".")
    end
    n = n + 1
  end
  print("Game over - you got as far as " .. best .. ".")
until not again()
