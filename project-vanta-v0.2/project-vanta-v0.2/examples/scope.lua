local function makeCounter(start)
    local value = start
    return function(step)
        value += step
        return value
    end
end

local counter = makeCounter(10)
print(counter(2), counter(3))