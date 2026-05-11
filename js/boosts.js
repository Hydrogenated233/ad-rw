// ================================================================
//  维度提升 & 反物质星系 / Dimension Boost & Antimatter Galaxy
// ================================================================
import { player } from './state.js';
import { max } from './utils.js';
import * as UP from './infinity.js';
import { START_ANTIMATTER, MAX_DIMS, START_DIMS } from './dims.js';

// ================================================================
//  维度提升 / Dimension Boost
// ================================================================

export function boostReqDim() {
  var n = player.value.dimensionBoosts.toNumber();
  if (n < 4) return START_DIMS + n;
  return MAX_DIMS;
}

export function boostReqAmt() {
  var reduce = UP.resetBoostReduce();
  return E(20 - reduce).add(E(15 - reduce).mul(max(E(0), player.value.dimensionBoosts.sub(4))));
}

export function boostAvailable() {
  var dimIdx = boostReqDim() - 1;
  return player.value.antimatterDimensions[dimIdx]
    && player.value.antimatterDimensions[dimIdx].gte(boostReqAmt());
}

export function buyDimensionBoost() {
  if (!boostAvailable()) return;
  player.value.dimensionBoosts = player.value.dimensionBoosts.add(1);
  for (var i = 0; i < MAX_DIMS; i++) {
    player.value.antimatterDimensions[i] = E(0);
    player.value.antimatterDimensionsBought[i] = E(0);
    player.value.antimatterDimensionsMul[i] = E(1);
  }
  player.value.countingFreqBought = E(0);
  player.value.antimatter = START_ANTIMATTER;
}

export function boostEffectText() {
  var n = player.value.dimensionBoosts.toNumber();
  if (n < 4) {
    return '解锁第' + (5 + n) + '维度，为第1-' + (n + 1) + '维度提供2x倍率';
  }
  if (n < 5) return '为第1-5维度提供2x倍率';
  if (n < 6) return '为第1-6维度提供2x倍率';
  if (n < 7) return '为第1-7维度提供2x倍率';
  return '为所有维度提供2x倍率';
}

// ================================================================
//  反物质星系 / Antimatter Galaxy
// ================================================================

export function galaxyReqAmt() {
  var reduce = UP.resetBoostReduce();
  return E(80 - reduce).add(player.value.galaxies.mul(E(60 - reduce)));
}

export function galaxyAvailable() {
  return player.value.antimatterDimensions[7]
    && player.value.antimatterDimensions[7].gte(galaxyReqAmt());
}

export function buyGalaxy() {
  if (!galaxyAvailable()) return;
  player.value.galaxies = player.value.galaxies.add(1);
  for (var i = 0; i < MAX_DIMS; i++) {
    player.value.antimatterDimensions[i] = E(0);
    player.value.antimatterDimensionsBought[i] = E(0);
    player.value.antimatterDimensionsMul[i] = E(1);
  }
  player.value.countingFreqBought = E(0);
  player.value.dimensionBoosts = E(0);
  player.value.antimatter = START_ANTIMATTER;
  UP.applySkipReset();
}
