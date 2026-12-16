import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutoGear,
  computeFuelAndRepairCost,
  computeKaflaSlotTarget,
  computePursuitStep,
  createTochanDuel,
  evaluateFarmStep,
  stepTochanDuel,
} from './mechanics';

test('Tochan tug-of-war resolves player victory when throttle and upgrades overpower opponent', () => {
  let state = createTochanDuel('tractor_red', 'Kisan Kesari 855 FE', 60, 25000);
  for (let i = 0; i < 120; i++) {
    state = stepTochanDuel(state, {
      playerHp: 85,
      playerEngineLevel: 3,
      playerThrottle: 1,
      torsionMode: true,
      gasBoostActive: true,
      diffLock: true,
      heavyRearTires: true,
      dt: 0.05,
    });
    if (state.outcome !== 'ongoing') break;
  }
  assert.equal(state.outcome, 'won');
  assert.equal(state.pullProgress, 1);
});

test('Tochan tug-of-war resolves loss when player applies zero throttle against heavy opponent', () => {
  let state = createTochanDuel('tractor_red', 'Kisan Kesari 855 FE', 95, 25000);
  for (let i = 0; i < 200; i++) {
    state = stepTochanDuel(state, {
      playerHp: 45,
      playerEngineLevel: 1,
      playerThrottle: 0,
      torsionMode: false,
      gasBoostActive: false,
      diffLock: false,
      heavyRearTires: false,
      dt: 0.05,
    });
    if (state.outcome !== 'ongoing') break;
  }
  assert.equal(state.outcome, 'lost');
  assert.equal(state.pullProgress, -1);
});

test('Kafla convoy places escort vehicles strictly behind leader heading', () => {
  // Leader at (0,0) facing +Z (rotY = 0)
  const slot0 = computeKaflaSlotTarget(0, 0, 0, 0);
  const slot1 = computeKaflaSlotTarget(0, 0, 0, 1);
  const slot2 = computeKaflaSlotTarget(0, 0, 0, 2);

  assert.ok(slot0.z < -8, 'First Kafla escort trails behind leader');
  assert.ok(slot1.z < slot0.z, 'Second row trails further behind');
  assert.ok(slot1.x > 0 && slot2.x < 0, 'Twin convoy slots flank left and right');
});

test('Police pursuit closes distance toward player and stops within intercept radius', () => {
  const step1 = computePursuitStep(0, 0, 0, 25, 20, 0.5);
  assert.ok(step1.z > 9 && step1.distance === 25);

  const close = computePursuitStep(0, 22, 0, 25, 20, 0.5);
  assert.equal(close.x, 0);
  assert.equal(close.z, 22);
});

test('Auto gear and fuel repair calculations stay bounded', () => {
  assert.equal(computeAutoGear(0, 100), 1);
  assert.equal(computeAutoGear(50, 100), 3);
  assert.equal(computeAutoGear(95, 100), 5);
  assert.equal(computeFuelAndRepairCost(100, 100, 100), 0);
  assert.ok(computeFuelAndRepairCost(50, 50, 50) > 0);
});

test('Farming lifecycle transitions cleanly from raw to harvest sale', () => {
  const ploughed = evaluateFarmStep({
    stage: 'raw',
    currentCrop: 'none',
    currentProgress: 0,
    currentMoisture: 0.2,
    selectedSeed: 'wheat',
    seedCost: 3500,
    cropPricePerKg: 26,
    cropYieldKg: 2100,
    cropDisplayName: 'Gehu (Wheat)',
    vehicleCategory: 'tractor',
    attachment: 'plough',
    walletINR: 50000,
  });
  assert.equal(ploughed.ok, true);
  assert.equal(ploughed.nextStage, 'ploughed');

  const sown = evaluateFarmStep({
    stage: ploughed.nextStage,
    currentCrop: ploughed.nextCrop,
    currentProgress: ploughed.nextProgress,
    currentMoisture: ploughed.nextMoisture,
    selectedSeed: 'wheat',
    seedCost: 3500,
    cropPricePerKg: 26,
    cropYieldKg: 2100,
    cropDisplayName: 'Gehu (Wheat)',
    vehicleCategory: 'tractor',
    attachment: 'seeder',
    walletINR: 50000,
  });
  assert.equal(sown.ok, true);
  assert.equal(sown.nextStage, 'sown');
  assert.equal(sown.walletDelta, -3500);

  const harvestedTrolley = evaluateFarmStep({
    stage: 'harvest_ready',
    currentCrop: 'wheat',
    currentProgress: 1,
    currentMoisture: 0.8,
    selectedSeed: 'wheat',
    seedCost: 3500,
    cropPricePerKg: 26,
    cropYieldKg: 2100,
    cropDisplayName: 'Gehu (Wheat)',
    vehicleCategory: 'tractor',
    attachment: 'trolley',
    walletINR: 46500,
  });
  assert.equal(harvestedTrolley.ok, true);
  assert.equal(harvestedTrolley.trolleyAddedKg, 2100);
  assert.equal(harvestedTrolley.nextStage, 'raw');
});
