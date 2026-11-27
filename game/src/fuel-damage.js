// Fuel and damage: the two budgets that turn a sortie into decisions.
export const LOW_FUEL_PERCENT = 22;
export const HEAVY_DAMAGE_PERCENT = 55;

export function createFuelDamageState() {
  return { fuel: 100, damage: 0, lowFuel: false, smoking: false, engineOut: false };
}

export function burnFuel(state, plane, dt) {
  if (plane.crashed || plane.landed) return;
  const burnRate = 0.55 + plane.throttle * 1.5;
  state.fuel = Math.max(0, state.fuel - burnRate * dt);
  state.lowFuel = state.fuel <= LOW_FUEL_PERCENT;
  state.engineOut = state.fuel <= 0;
  if (state.engineOut) plane.throttle = 0;
}

export function applyDamage(state, amount) {
  state.damage = Math.min(100, state.damage + amount);
  state.smoking = state.damage >= 25;
  return state.damage;
}

export function refuelAndRepair(state) {
  state.fuel = 100;
  state.damage = Math.max(0, state.damage - 40);
  state.lowFuel = false;
  state.smoking = state.damage >= 25;
  state.engineOut = false;
}

export function damagePowerLoss(state) {
  return state.damage >= HEAVY_DAMAGE_PERCENT ? 0.72 : 1;
}
