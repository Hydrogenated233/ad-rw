// ================================================================
// 玩家状态 / Player State & Validation
// ================================================================
import { showNotify } from './utils.js';

var { ref } = Vue;

/**
 * 默认玩家状态
 */
export function defaultPlayer() {
  return {
    antimatter: E(10),
    antimatterDimensions:      [E(0), E(0), E(0), E(0), E(0), E(0), E(0), E(0)],
    antimatterDimensionsBought: [E(0), E(0), E(0), E(0), E(0), E(0), E(0), E(0)],
    antimatterDimensionsMul:    [E(1), E(1), E(1), E(1), E(1), E(1), E(1), E(1)],
    countingFreqBought: E(0),
    dimensionBoosts: E(0),
    galaxies: E(0),
    infinityPoints: E(0),
    infinityTimes: E(0),
    InfinityBreaked: false,
    infinityUpgrades: [],
    infinityUpgradeCounts: {},
    totalTimePlayed: 0,
    thisInfinityTime: 0,
    fastestInfinity: null,
    bestIPPerMin: E(0),
  };
}

/** 全局响应式玩家状态 */
export var player = ref(defaultPlayer());

/**
 * 深拷贝一个默认值
 * @param {any} val
 */
export function cloneDefault(val) {
  if (val instanceof ExpantaNum) return E(val);
  if (Array.isArray(val)) return val.map(cloneDefault);
  if (typeof val === 'object' && val !== null) {
    var obj = {};
    for (var k in val) { if (val.hasOwnProperty(k)) obj[k] = cloneDefault(val[k]); }
    return obj;
  }
  return val;
}

/**
 * @param {object} target
 * @param {string} key
 * @param {any} def
 */
export function setDefault(target, key, def) {
  target[key] = cloneDefault(def);
}

/**
 * 递归校验 player：补全缺失属性 + 替换非法值
 * @returns {string[]}
 */
export function validatePlayer(target, defaults, prefix) {
  var fixed = [];
  prefix = prefix || '';
  for (var key in defaults) {
    if (!defaults.hasOwnProperty(key)) continue;
    var isArr = Array.isArray(target);
    var fullPath = prefix
      ? (isArr ? prefix + '[' + key + ']' : prefix + '.' + key)
      : key;
    var def = defaults[key];

    if (!(key in target)) {
      setDefault(target, key, def);
      fixed.push(fullPath);
    } else {
      var val = target[key];
      if (def === null) continue; // nullable 字段，不校验
      if (val === null || val === undefined ||
          (def instanceof ExpantaNum && !(val instanceof ExpantaNum)) ||
          (val instanceof ExpantaNum && val.isNaN()) ||
          (typeof val === 'number' && isNaN(val))) {
        setDefault(target, key, def);
        fixed.push(fullPath);
      } else if (
        typeof def === 'object' && def !== null && !(def instanceof ExpantaNum) &&
        typeof val === 'object' && val !== null && !(val instanceof ExpantaNum)
      ) {
        var sub = validatePlayer(val, def, fullPath);
        for (var i = 0; i < sub.length; i++) fixed.push(sub[i]);
      }
    }
  }
  return fixed;
}

/**
 * 加载并校验存档
 * @returns {object | null}
 */
export function loadAndValidate(rawData) {
  if (!rawData) return null;
  var fixed = validatePlayer(rawData, defaultPlayer(), '');
  if (fixed.length > 0) {
    showNotify('检测到非法值：' + fixed.join('、') + '，已自动重置为默认值');
  }
  return rawData;
}
