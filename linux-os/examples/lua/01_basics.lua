-- Lua basics: tables, loops and functions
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

local function factorial(n)
  if n <= 1 then return 1 end
  return n * factorial(n - 1)
end

repeat
  local n = ask_int("Factorials up to", 6, 1, 20)
  for i = 1, n do
    print(i .. "! = " .. string.format("%.0f", factorial(i)))
  end
until not again()
