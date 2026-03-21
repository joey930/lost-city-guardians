export function createResourceState() {
    return {
        wood: 50, stone: 0, food: 30, iron: 0, gold: 0, leather: 0,
        caps: { wood: 200, stone: 200, food: 200, iron: 100, gold: 100, leather: 100 },
    };
}

export function canAfford(resources, cost) {
    return Object.entries(cost).every(([key, amount]) => resources[key] >= amount);
}

export function spendResources(resources, cost) {
    if (!canAfford(resources, cost)) return false;
    Object.entries(cost).forEach(([key, amount]) => { resources[key] -= amount; });
    return true;
}

export function addResource(resources, type, amount) {
    resources[type] = Math.min(resources[type] + amount, resources.caps[type]);
}
