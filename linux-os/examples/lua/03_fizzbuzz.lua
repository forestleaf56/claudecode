-- FizzBuzz in Lua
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
  return ask("Run again? (y/n) "):lower():sub(1, 1) == "y"
end

repeat
  for i = 1, ask_int("Count up to", 15, 1, 1000) do
    if i % 15 == 0 then print("FizzBuzz")
    elseif i % 3 == 0 then print("Fizz")
    elseif i % 5 == 0 then print("Buzz")
    else print(i) end
  end
until not again()
