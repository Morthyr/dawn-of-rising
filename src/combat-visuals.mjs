import { getWarriorMaximumHealth } from "./game-state.mjs";

export function getFatigueIndicator(warrior) {
  return warrior.fatigueRemaining > 0
    ? `zZz ${Math.ceil(warrior.fatigueRemaining / 1000)}s`
    : "";
}

export function getWarriorCombatStatus(warrior, target) {
  const level = warrior.level ?? 1;
  const xp = warrior.xp ?? 0;
  const xpToNextLevel = warrior.xpToNextLevel ?? 10;
  const maximumHealth = getWarriorMaximumHealth(level);
  const resting = warrior.fatigueRemaining > 0;
  const targetText = target
    ? target.type === "raider"
      ? `Raider #${target.id} · ${Math.max(0, Math.ceil(target.health))} HP`
      : `Wolf #${target.id} · ${Math.max(0, Math.ceil(target.health))}/10 HP`
    : "no reachable target";
  return {
    status: resting
      ? `Warrior · Resting · ${Math.ceil(warrior.fatigueRemaining / 1000)}s`
      : `Warrior · Level ${level} · ${xp}/${xpToNextLevel} XP · ${warrior.health}/${maximumHealth} HP`,
    help: `Target: ${targetText} · Level ${level} · ${xp}/${xpToNextLevel} XP · ${warrior.health}/${maximumHealth} HP${level >= 5
      ? ` · Stomp ${warrior.stompCooldownRemaining > 0 ? `${Math.ceil(warrior.stompCooldownRemaining / 1000)}s` : "ready"}`
      : ""}`,
  };
}
