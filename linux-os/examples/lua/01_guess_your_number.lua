-- Think of a number - the computer guesses it (binary search with a Lua loop)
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


repeat
  local top = ask_int("Think of a number between 1 and", 100, 2, 1000000)
  local lo, hi, tries, found = 1, top, 0, false
  while lo <= hi do
    local mid = (lo + hi) // 2
    tries = tries + 1
    local reply = ask("Is it " .. mid .. "? (h = higher, l = lower, c = correct) "):lower():sub(1, 1)
    if reply == "c" then found = true break
    elseif reply == "h" then lo = mid + 1
    elseif reply == "l" then hi = mid - 1
    else print("Please answer h, l or c.") tries = tries - 1 end
  end
  if found then print("Got it in " .. tries .. " tries!")
  else print("Hmm, your answers don't add up - did you change your number?") end
until not again()
