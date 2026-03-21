export function createResourceState() {
    return {
        wood: 60, stone: 10, food: 40, iron: 0, gold: 0, leather: 0,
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

export function updatePopulation(gameState, dt) {
    const popTimer = gameState._popTimer || 0;
    gameState._popTimer = popTimer + dt * gameState.gameSpeed;

    if (gameState._popTimer >= 30) {
        gameState._popTimer -= 30;

        // Food consumption: 2 food per person
        const foodNeeded = gameState.population.current * 2;
        if (gameState.resources.food >= foodNeeded) {
            gameState.resources.food -= foodNeeded;

            // Grow population if food > 40% capacity and room available
            if (gameState.resources.food > gameState.resources.caps.food * 0.4
                && gameState.population.current < gameState.population.max) {
                gameState.population.current++;
            }
        } else {
            // Starvation: population slowly decreases
            gameState.resources.food = 0;
            if (gameState.population.current > 1) {
                gameState.population.current--;
            }
        }
    }
}

export function checkVillageStage(gameState, VILLAGE_STAGES, showNotification) {
    const stages = Object.values(VILLAGE_STAGES);
    const builtCount = gameState.buildings.filter(b => b.built).length;

    for (const stage of stages) {
        if (stage.level > gameState.villageStage
            && gameState.population.current >= stage.popReq
            && builtCount >= stage.buildingReq) {
            gameState.villageStage = stage.level;
            showNotification(gameState, `마을이 ${stage.name}(으)로 발전했습니다!`, 5000);
        }
    }
}
