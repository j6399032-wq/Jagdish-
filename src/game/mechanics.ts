import type { CropType, FieldStage, TractorAttachmentType, VehicleCategory } from './catalog';

export interface TochanDuelState {
  active: boolean;
  opponentId: string;
  opponentName: string;
  opponentHp: number;
  pullProgress: number; // -1 (opponent wins) to +1 (player wins)
  tension: number; // 0..1 visual chain tension
  elapsedSec: number;
  rewardINR: number;
  outcome: 'ongoing' | 'won' | 'lost';
}

export interface TochanInput {
  playerHp: number;
  playerEngineLevel: number;
  playerThrottle: number;
  torsionMode: boolean;
  gasBoostActive: boolean;
  diffLock: boolean;
  heavyRearTires: boolean;
  dt: number;
}

export function createTochanDuel(
  opponentId = 'tractor_red',
  opponentName = 'Kisan Kesari 855 FE',
  opponentHp = 65,
  rewardINR = 25000,
): TochanDuelState {
  return {
    active: true,
    opponentId,
    opponentName,
    opponentHp,
    pullProgress: 0,
    tension: 0.4,
    elapsedSec: 0,
    rewardINR,
    outcome: 'ongoing',
  };
}

export function stepTochanDuel(state: TochanDuelState, input: TochanInput): TochanDuelState {
  if (!state.active || state.outcome !== 'ongoing') return state;

  const dt = Math.max(0, Math.min(0.1, input.dt));
  const effectiveHp = input.playerHp * (1 + (input.playerEngineLevel - 1) * 0.25);
  const modMult =
    (input.torsionMode ? 1.28 : 1.0) *
    (input.gasBoostActive ? 1.38 : 1.0) *
    (input.diffLock ? 1.12 : 0.9) *
    (input.heavyRearTires ? 1.15 : 1.0);

  const playerForce = effectiveHp * Math.max(0.05, input.playerThrottle) * modMult;

  // Opponent surges rhythmically so player must apply throttle/boosts to win
  const aiWave = 0.72 + Math.sin(state.elapsedSec * 2.4) * 0.18;
  const opponentForce = state.opponentHp * aiWave * 1.05;

  const netDiff = (playerForce - opponentForce) / Math.max(40, state.opponentHp + effectiveHp);
  const nextProgress = Math.max(-1, Math.min(1, state.pullProgress + netDiff * dt * 0.95));
  const nextElapsed = state.elapsedSec + dt;
  const tension = Math.min(1, 0.35 + (playerForce + opponentForce) / 260);

  let outcome: TochanDuelState['outcome'] = 'ongoing';
  if (nextProgress >= 1) outcome = 'won';
  else if (nextProgress <= -1) outcome = 'lost';

  return {
    ...state,
    pullProgress: nextProgress,
    tension,
    elapsedSec: nextElapsed,
    outcome,
  };
}

export function computeKaflaSlotTarget(
  leaderX: number,
  leaderZ: number,
  leaderRotY: number,
  slotIndex: number,
): { x: number; z: number } {
  // Staggered VIP convoy formation behind the leader vehicle:
  // slot 0: center escort directly behind; slots 1-2: row 2 left/right; slots 3-4: row 3 left/right
  const row = slotIndex === 0 ? 1 : Math.floor((slotIndex + 1) / 2) + 1;
  const side = slotIndex === 0 ? 0 : slotIndex % 2 === 1 ? 1 : -1;
  const backDist = 4.5 + row * 7.2;
  const lateralOffset = side * 3.8;

  const fwdX = Math.sin(leaderRotY);
  const fwdZ = Math.cos(leaderRotY);
  const rightX = Math.cos(leaderRotY);
  const rightZ = -Math.sin(leaderRotY);

  return {
    x: leaderX - fwdX * backDist + rightX * lateralOffset,
    z: leaderZ - fwdZ * backDist + rightZ * lateralOffset,
  };
}

export function computePursuitStep(
  chaserX: number,
  chaserZ: number,
  targetX: number,
  targetZ: number,
  chaserSpeedMs: number,
  dt: number,
): { x: number; z: number; rotY: number; distance: number } {
  const dx = targetX - chaserX;
  const dz = targetZ - chaserZ;
  const dist = Math.hypot(dx, dz);
  const rotY = Math.atan2(dx, dz);

  if (dist < 4.8) {
    return { x: chaserX, z: chaserZ, rotY, distance: dist };
  }

  const step = Math.min(dist - 4.2, chaserSpeedMs * dt);
  return {
    x: chaserX + (dx / dist) * step,
    z: chaserZ + (dz / dist) * step,
    rotY,
    distance: dist,
  };
}

export function computeAutoGear(speedKmh: number, maxSpeedKmh: number): number {
  const safeMax = Math.max(20, maxSpeedKmh);
  if (speedKmh < safeMax * 0.18) return 1;
  if (speedKmh < safeMax * 0.38) return 2;
  if (speedKmh < safeMax * 0.62) return 3;
  if (speedKmh < safeMax * 0.84) return 4;
  return 5;
}

export function computeFuelAndRepairCost(fuel: number, health: number, gasLevel: number): number {
  return Math.max(
    0,
    Math.ceil((100 - fuel) * 45 + (100 - health) * 80 + (100 - gasLevel) * 20),
  );
}

export interface FarmStepResult {
  nextStage: FieldStage;
  nextCrop: CropType;
  nextProgress: number;
  nextMoisture: number;
  walletDelta: number;
  trolleyCrop: CropType;
  trolleyAddedKg: number;
  message: string;
  ok: boolean;
}

export function evaluateFarmStep(params: {
  stage: FieldStage;
  currentCrop: CropType;
  currentProgress: number;
  currentMoisture: number;
  selectedSeed: CropType;
  seedCost: number;
  cropPricePerKg: number;
  cropYieldKg: number;
  cropDisplayName: string;
  vehicleCategory: VehicleCategory;
  attachment: TractorAttachmentType;
  walletINR: number;
}): FarmStepResult {
  const {
    stage,
    currentCrop,
    currentProgress,
    currentMoisture,
    selectedSeed,
    seedCost,
    cropPricePerKg,
    cropYieldKg,
    cropDisplayName,
    vehicleCategory,
    attachment,
    walletINR,
  } = params;

  if (stage === 'raw') {
    if (attachment === 'plough' || attachment === 'rotavator' || vehicleCategory === 'tractor') {
      return {
        nextStage: 'ploughed',
        nextCrop: 'none',
        nextProgress: 0,
        nextMoisture: currentMoisture,
        walletDelta: 0,
        trolleyCrop: 'none',
        trolleyAddedKg: 0,
        message: 'Field ploughed! Next: Sow seeds with Seeder.',
        ok: true,
      };
    }
    return {
      nextStage: stage,
      nextCrop: currentCrop,
      nextProgress: currentProgress,
      nextMoisture: currentMoisture,
      walletDelta: 0,
      trolleyCrop: 'none',
      trolleyAddedKg: 0,
      message: 'Use a Tractor (with Plough or Rotavator) to plough raw soil.',
      ok: false,
    };
  }

  if (stage === 'ploughed') {
    if (selectedSeed === 'none') {
      return {
        nextStage: stage,
        nextCrop: currentCrop,
        nextProgress: currentProgress,
        nextMoisture: currentMoisture,
        walletDelta: 0,
        trolleyCrop: 'none',
        trolleyAddedKg: 0,
        message: 'Select a crop seed first.',
        ok: false,
      };
    }
    if (walletINR < seedCost) {
      return {
        nextStage: stage,
        nextCrop: currentCrop,
        nextProgress: currentProgress,
        nextMoisture: currentMoisture,
        walletDelta: 0,
        trolleyCrop: 'none',
        trolleyAddedKg: 0,
        message: `Need ₹${seedCost.toLocaleString('en-IN')} for ${cropDisplayName} seeds.`,
        ok: false,
      };
    }
    return {
      nextStage: 'sown',
      nextCrop: selectedSeed,
      nextProgress: 0.08,
      nextMoisture: currentMoisture,
      walletDelta: -seedCost,
      trolleyCrop: 'none',
      trolleyAddedKg: 0,
      message: `Sowed ${cropDisplayName}! Next: Irrigate with Water Tanker or Pump.`,
      ok: true,
    };
  }

  if (stage === 'sown') {
    return {
      nextStage: 'irrigated',
      nextCrop: currentCrop,
      nextProgress: currentProgress,
      nextMoisture: 1.0,
      walletDelta: 0,
      trolleyCrop: 'none',
      trolleyAddedKg: 0,
      message: 'Field irrigated! Crops are now growing.',
      ok: true,
    };
  }

  if (stage === 'irrigated' || stage === 'growing') {
    const nextProgress = Math.min(1, currentProgress + 0.35);
    return {
      nextStage: nextProgress >= 1 ? 'harvest_ready' : stage,
      nextCrop: currentCrop,
      nextProgress,
      nextMoisture: 1.0,
      walletDelta: 0,
      trolleyCrop: 'none',
      trolleyAddedKg: 0,
      message: `Watered (${Math.round(nextProgress * 100)}% grown).`,
      ok: true,
    };
  }

  if (stage === 'harvest_ready' && currentCrop !== 'none') {
    if (vehicleCategory === 'harvester' || attachment === 'trolley' || vehicleCategory === 'tractor') {
      if (attachment === 'trolley') {
        return {
          nextStage: 'raw',
          nextCrop: 'none',
          nextProgress: 0,
          nextMoisture: 0.25,
          walletDelta: 0,
          trolleyCrop: currentCrop,
          trolleyAddedKg: cropYieldKg,
          message: `Harvested ${cropYieldKg} kg ${cropDisplayName} into Trolley! Sell at Anaj Mandi.`,
          ok: true,
        };
      }
      const payout = Math.round(cropYieldKg * cropPricePerKg);
      return {
        nextStage: 'raw',
        nextCrop: 'none',
        nextProgress: 0,
        nextMoisture: 0.25,
        walletDelta: payout,
        trolleyCrop: 'none',
        trolleyAddedKg: 0,
        message: `Harvested & sold ${cropDisplayName} for ₹${payout.toLocaleString('en-IN')}!`,
        ok: true,
      };
    }
  }

  return {
    nextStage: stage,
    nextCrop: currentCrop,
    nextProgress: currentProgress,
    nextMoisture: currentMoisture,
    walletDelta: 0,
    trolleyCrop: 'none',
    trolleyAddedKg: 0,
    message: 'Use a Tractor or Combine Harvester to harvest crops.',
    ok: false,
  };
}
