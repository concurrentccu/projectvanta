local Players = game:GetService("Players")
local playerCount = #Players:GetPlayers()

local function greet(player)
    print("Hello, " .. player.Name)
end

for _, player in Players:GetPlayers() do
    greet(player)
end

print("Players:", playerCount)