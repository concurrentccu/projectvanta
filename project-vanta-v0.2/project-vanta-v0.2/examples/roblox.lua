local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local function onPlayerAdded(player)
    local character = player.Character or player.CharacterAdded:Wait()
    print(player.Name, character.Name)
end

Players.PlayerAdded:Connect(onPlayerAdded)

RunService.Heartbeat:Connect(function(deltaTime)
    local elapsed = deltaTime
    if elapsed > 0 then
        task.wait()
    end
end)