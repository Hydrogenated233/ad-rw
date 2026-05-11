// ================================================================
//  反物质维度 & 计数频率 / Antimatter Dimensions & Counting Freq
// ================================================================
import { player } from './state.js';
import * as UP from './infinity.js';

// 常量
export var MAX_DIMS = 8;
export var START_DIMS = 4;
export var DIM_BASE_COSTS = [E(10), E(100), E("1e4"), E("1e6"), E("1e9"), E("1e13"), E("1e18"), E("1e24")];
export var DIM_PER10_MUL = [E("1e3"), E("1e4"), E("1e5"), E("1e6"), E("1e8"), E("1e10"), E("1e12"), E("1e15")];
export var FREQ_BASE = E(1.1245);
export var FREQ_COST_BASE = E(10);
export var START_ANTIMATTER = E(10);

// ================================================================
//  维度工具 / Dimension Helpers
// ================================================================

/**
 * @param {number} idx (1-indexed)
 */
export function getAdimInfos(idx) {
  var i = idx - 1;
  return {
    amount: player.value.antimatterDimensions[i],
    bought: player.value.antimatterDimensionsBought[i],
    multi: player.value.antimatterDimensionsMul[i],
  };
}

export function maxDims() {
  return Math.min(START_DIMS + player.value.dimensionBoosts.toNumber(), MAX_DIMS);
}

/**
 * 维度提升倍率
 * @param {number} idx (1-indexed)
 */
export function boostMul(idx) {
  var n = player.value.dimensionBoosts.toNumber();
  var affected = Math.max(0, n - (idx - 1));
  return UP.boostMulBase().pow(affected);
}

/**
 * 维度倍率：购买10个翻倍 × 维度提升 × 升级效果
 * @param {number} idx (1-indexed)
 */
export function AdimMul(idx) {
  var bought = player.value.antimatterDimensionsBought[idx - 1];
  var tenths = bought.div(10).floor();
  return UP.dimMulBase().pow(tenths).mul(boostMul(idx))
    .mul(UP.infinityDimMult(idx)).mul(UP.timeMultEffect()).mul(UP.timeMult2Effect())
    .mul(idx === 1 ? UP.unspentBonusEffect() : E(1));
}

// ================================================================
//  反物质产出 / Antimatter Production
// ================================================================

/**
 * @param {number} tps
 */
export function gain(tps) {
  var dim1 = getAdimInfos(1);
  var raw = dim1.amount.mul(dim1.multi);
  if (raw.eq(E(0))) return E(0);
  return raw.div(tps).mul(countingFreq()).mul(window.__dev_gamespeed || 1);
}

/**
 * @param {number} idx (0-indexed)
 */
export function AdimTickAdd(idx) {
  if (idx < 0 || idx >= player.value.antimatterDimensions.length) return E(0);
  return player.value.antimatterDimensions[idx]
    .mul(player.value.antimatterDimensionsMul[idx])
    .mul(countingFreq())
    .mul(window.__dev_gamespeed || 1);
}

// ================================================================
//  维度购买 / Dimension Purchase
// ================================================================

export function AdimCost(idx) {
  var bought = player.value.antimatterDimensionsBought[idx - 1];
  var tenths = bought.div(10).floor();
  return DIM_BASE_COSTS[idx - 1].mul(DIM_PER10_MUL[idx - 1].pow(tenths));
}

export function AdimCost10(idx) {
  var current = player.value.antimatterDimensionsBought[idx - 1];
  var target = current.mod(10).eq(0)
    ? current.add(10)
    : current.div(10).floor().add(1).mul(10);
  var need = target.sub(current);
  return AdimCost(idx).mul(need);
}

export function canBuy(cost) {
  return player.value.antimatter.gte(cost);
}

export function buyAdim(idx) {
  var cost = AdimCost(idx);
  if (!canBuy(cost)) return;
  player.value.antimatter = player.value.antimatter.sub(cost);
  player.value.antimatterDimensions[idx - 1] = player.value.antimatterDimensions[idx - 1].add(1);
  player.value.antimatterDimensionsBought[idx - 1] = player.value.antimatterDimensionsBought[idx - 1].add(1);
}

export function buyAdim10(idx) {
  var i = idx - 1;
  var current = player.value.antimatterDimensionsBought[i];
  var target = current.mod(10).eq(0)
    ? current.add(10)
    : current.div(10).floor().add(1).mul(10);
  while (player.value.antimatterDimensionsBought[i].lt(target) && canBuy(AdimCost(idx))) {
    buyAdim(idx);
  }
}

// ================================================================
//  计数频率 / Counting Frequency
// ================================================================

export function countingFreqPre() {
  var galMult = UP.galaxyBoostMult();
  return FREQ_BASE.add(player.value.galaxies.mul(0.02).mul(galMult));
}

export function countingFreq() {
  return countingFreqPre().pow(player.value.countingFreqBought);
}

export function countingFreqCost() {
  return FREQ_COST_BASE.pow(player.value.countingFreqBought.add(3));
}

export function buyCountingFreq() {
  if (!canBuy(countingFreqCost())) return;
  player.value.antimatter = player.value.antimatter.sub(countingFreqCost());
  player.value.countingFreqBought = player.value.countingFreqBought.add(1);
}

export function buyMax() {
  var changed = true;
  while (changed) {
    changed = false;
    for (var i = maxDims(); i >= 1; i--) {
      if (canBuy(AdimCost10(i))) {
        buyAdim10(i);
        changed = true;
      }
    }
    if (canBuy(countingFreqCost())) {
      buyCountingFreq();
      changed = true;
    }
  }
}
