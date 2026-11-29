-- Tables as objects with metatables: a bank account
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

local Account = {}
Account.__index = Account

function Account.new(owner, balance)
  return setmetatable({owner = owner, balance = balance or 0}, Account)
end

function Account:deposit(v) self.balance = self.balance + v end

function Account:withdraw(v)
  if v > self.balance then error("insufficient funds", 0) end
  self.balance = self.balance - v
end

local name = ask("Account owner [Ada]: ")
local acc = Account.new(name ~= "" and name or "Ada", 100)
while true do
  local cmd = ask("(d)eposit, (w)ithdraw, (b)alance or (q)uit? "):lower():sub(1, 1)
  if cmd == "q" or cmd == "" then break end
  local ok, err = true, nil
  if cmd == "d" then ok, err = pcall(acc.deposit, acc, ask_int("Amount", 10, 1, 1000000))
  elseif cmd == "w" then ok, err = pcall(acc.withdraw, acc, ask_int("Amount", 10, 1, 1000000)) end
  if not ok then print("error: " .. err) end
  print(acc.owner .. " has " .. acc.balance)
end
