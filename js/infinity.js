// ================================================================
//  无限系统 & 无限升级 / Infinity & Upgrades
// ================================================================
import { player } from './state.js';
import { max } from './utils.js';

// 无限阈值
export var INFINITY = E(2).pow(1024);

// ================================================================
//  无限基础 / Infinity Core
// ================================================================

export function infinityPointsGain() {
  if (player.value.antimatter.lt(INFINITY)) return E(0);
  return E(10).pow(player.value.antimatter.log10().floor().div(308).sub(0.75)).floor().mul(ipMultEffect());
}

export function doInfinity() {
  var gained = infinityPointsGain();
  player.value.infinityPoints = player.value.infinityPoints.add(gained);
  player.value.infinityTimes = player.value.infinityTimes.add(1);
  // 最快无限追踪
  if ((player.value.fastestInfinity === null || player.value.thisInfinityTime < player.value.fastestInfinity) && player.value.thisInfinityTime > 0) {
    player.value.fastestInfinity = player.value.thisInfinityTime;
  }
  // 最佳 IP/min
  if (player.value.thisInfinityTime > 0) {
    var ipPerMin = gained.div(player.value.thisInfinityTime / 60);
    if (ipPerMin.gt(player.value.bestIPPerMin)) {
      player.value.bestIPPerMin = ipPerMin;
    }
  }
  player.value.thisInfinityTime = 0;
  // 重置维度
  for (var i = 0; i < 8; i++) {
    player.value.antimatterDimensions[i] = E(0);
    player.value.antimatterDimensionsBought[i] = E(0);
    player.value.antimatterDimensionsMul[i] = E(1);
  }
  player.value.countingFreqBought = E(0);
  player.value.dimensionBoosts = E(0);
  player.value.galaxies = E(0);
  player.value.antimatter = E(10);
  // skipReset 升级效果
  applySkipReset();
}

// ================================================================
//  无限升级定义 / Infinity Upgrade Definitions
// ================================================================

/** @type {{id:string,cost:number,prereq:string|null,name:string,desc:string,detail:string}[]} */
export var INFINITY_UPGRADES = [
  { id: 'timeMult', cost: 1, prereq: null, name: 'timeMult',
    desc: '反物质维度基于游戏时长获得倍率', detail: '(m/2)<sup>0.15</sup>, m=已玩游戏分钟' },
  { id: '18Mult', cost: 1, prereq: 'timeMult', name: '18Mult',
    desc: '第1和第8维度基于无限次数获得倍率', detail: '1 + I/5, I=无限次数' },
  { id: '36Mult', cost: 1, prereq: '18Mult', name: '36Mult',
    desc: '第3和第6维度基于无限次数获得倍率', detail: '1 + I/5, I=无限次数' },
  { id: 'resetBoost', cost: 1, prereq: '36Mult', name: 'resetBoost',
    desc: '维度提升和星系所需维度减少9', detail: '' },
  { id: 'dimMult', cost: 1, prereq: null, name: 'dimMult',
    desc: '购买10个维度倍率提升 (2x → 2.2x)', detail: '' },
  { id: '27Mult', cost: 1, prereq: 'dimMult', name: '27Mult',
    desc: '第2和第7维度基于无限次数获得倍率', detail: '1 + I/5, I=无限次数' },
  { id: '45Mult', cost: 1, prereq: '27Mult', name: '45Mult',
    desc: '第4和第5维度基于无限次数获得倍率', detail: '1 + I/5, I=无限次数' },
  { id: 'galaxyBoost', cost: 1, prereq: '45Mult', name: 'galaxyBoost',
    desc: '所有星系强度翻倍', detail: '' },
  { id: 'timeMult2', cost: 1, prereq: null, name: 'timeMult2',
    desc: '反物质维度基于本次无限时间获得倍率', detail: '(m/4)<sup>0.25</sup>, m=本次无限分钟' },
  { id: 'unspentBonus', cost: 5, prereq: 'timeMult2', name: 'unspentBonus',
    desc: '第1维度基于未花费无限点获得倍率', detail: '1 + (IP/2)<sup>1.5</sup>' },
  { id: 'resetMult', cost: 7, prereq: 'unspentBonus', name: 'resetMult',
    desc: '维度提升倍率提升 (2x → 2.5x)', detail: '' },
  { id: 'passiveGen', cost: 10, prereq: 'resetMult', name: 'passiveGen',
    desc: '自动生成无限点（基于最快无限）', detail: '每(最快无限×10)秒生成一次坍缩量' },
  { id: 'skipReset1', cost: 20, prereq: null, name: 'skipReset1',
    desc: '大坍缩/星系后初始解锁第5维度 + 1提升', detail: '' },
  { id: 'skipReset2', cost: 40, prereq: 'skipReset1', name: 'skipReset2',
    desc: '大坍缩/星系后初始解锁第6维度 + 2提升', detail: '' },
  { id: 'skipReset3', cost: 80, prereq: 'skipReset2', name: 'skipReset3',
    desc: '大坍缩/星系后初始解锁第7维度 + 3提升', detail: '' },
  { id: 'skipResetGalaxy', cost: 300, prereq: 'skipReset3', name: 'skipResetGalaxy',
    desc: '大坍缩/星系后初始解锁第8维度 + 4提升 + 1星系', detail: '' },
  { id: 'ipOffline', cost: 1000, prereq: null, name: 'ipOffline',
    desc: '离线时获得50%最佳IP/min', detail: '' },
  { id: 'ipMult', cost: 10, prereq: 'passiveGen', name: 'ipMult',
    desc: 'IP倍率翻倍', detail: '每购买一次 ×2，基础 1' },
];

// ================================================================
//  升级查询与购买 / Upgrade Query & Purchase
// ================================================================

export function hasInfinityUpgrade(id) {
  if (id === 'ipMult') return (player.value.infinityUpgradeCounts[id] || 0) > 0;
  return player.value.infinityUpgrades.indexOf(id) !== -1;
}

export function getInfinityUpgradeCount(id) {
  return player.value.infinityUpgradeCounts[id] || 0;
}

export function getUpgradeCost(id) {
  if (id === 'ipMult') {
    var count = getInfinityUpgradeCount('ipMult');
    return E(10).pow(count + 1);
  }
  var upg = INFINITY_UPGRADES.find(function (u) { return u.id === id; });
  return upg ? E(upg.cost) : E(Infinity);
}

export function canBuyInfinityUpgrade(id) {
  var upg = INFINITY_UPGRADES.find(function (u) { return u.id === id; });
  if (!upg) return false;
  if (upg.prereq && !hasInfinityUpgrade(upg.prereq)) return false;
  return player.value.infinityPoints.gte(getUpgradeCost(id));
}

export function buyInfinityUpgrade(id) {
  var upg = INFINITY_UPGRADES.find(function (u) { return u.id === id; });
  if (!upg) return;
  var cost = getUpgradeCost(id);
  if (!player.value.infinityPoints.gte(cost)) return;
  player.value.infinityPoints = player.value.infinityPoints.sub(cost);
  if (id === 'ipMult') {
    player.value.infinityUpgradeCounts[id] = getInfinityUpgradeCount('ipMult') + 1;
  } else {
    player.value.infinityUpgrades.push(id);
  }
}
// skipReset 应用
export function applySkipReset() {
  if (hasInfinityUpgrade('skipReset1')) {
    player.value.dimensionBoosts = max(player.value.dimensionBoosts, E(1));
  }
  if (hasInfinityUpgrade('skipReset2')) {
    player.value.dimensionBoosts = max(player.value.dimensionBoosts, E(2));
  }
  if (hasInfinityUpgrade('skipReset3')) {
    player.value.dimensionBoosts = max(player.value.dimensionBoosts, E(3));
  }
  if (hasInfinityUpgrade('skipResetGalaxy')) {
    player.value.dimensionBoosts = max(player.value.dimensionBoosts, E(4));
    player.value.galaxies = max(player.value.galaxies, E(1));
  }
}

// ================================================================
//  升级效果函数 / Upgrade Effect Functions
// ================================================================

export function dimMulBase() {
  return hasInfinityUpgrade('dimMult') ? E(2.2) : E(2);
}

export function boostMulBase() {
  return hasInfinityUpgrade('resetMult') ? E(2.5) : E(2);
}

export function resetBoostReduce() {
  return hasInfinityUpgrade('resetBoost') ? 9 : 0;
}

export function galaxyBoostMult() {
  return hasInfinityUpgrade('galaxyBoost') ? E(2) : E(1);
}

export function infinityDimMult(idx) {
  var I = player.value.infinityTimes.toNumber();
  var m = E(1).add(E(I).div(5));
  if ((idx === 1 || idx === 8) && hasInfinityUpgrade('18Mult')) return m;
  if ((idx === 2 || idx === 7) && hasInfinityUpgrade('27Mult')) return m;
  if ((idx === 3 || idx === 6) && hasInfinityUpgrade('36Mult')) return m;
  if ((idx === 4 || idx === 5) && hasInfinityUpgrade('45Mult')) return m;
  return E(1);
}

export function timeMultEffect() {
  if (!hasInfinityUpgrade('timeMult')) return E(1);
  var minutes = player.value.totalTimePlayed / 60;
  if (minutes <= 0) return E(1);
  return max(E(1), E(minutes / 2).pow(0.15));
}

export function timeMult2Effect() {
  if (!hasInfinityUpgrade('timeMult2')) return E(1);
  var minutes = player.value.thisInfinityTime / 60;
  if (minutes <= 0) return E(1);
  return max(E(1), E(minutes / 4).pow(0.25));
}

export function unspentBonusEffect() {
  if (!hasInfinityUpgrade('unspentBonus')) return E(1);
  var ip = player.value.infinityPoints;
  return E(1).add(max(E(0), ip.div(2)).pow(1.5));
}

export function ipMultEffect() {
  var count = getInfinityUpgradeCount('ipMult');
  return E(2).pow(count);
}

// ================================================================
//  升级当前效果显示 / Current Effect Display
// ================================================================

export function getUpgradeCurrentEffect(upgId) {
  switch (upgId) {
    case 'timeMult':
      return '×' + format(timeMultEffect());
    case '18Mult':
      return '×' + format(infinityDimMult(1));
    case '36Mult':
      return '×' + format(infinityDimMult(3));
    case 'resetBoost':
      return '需求 -9';
    case 'dimMult':
      return '×' + format(dimMulBase());
    case '27Mult':
      return '×' + format(infinityDimMult(2));
    case '45Mult':
      return '×' + format(infinityDimMult(4));
    case 'galaxyBoost':
      return '×2';
    case 'timeMult2':
      return '×' + format(timeMult2Effect());
    case 'unspentBonus':
      return '×' + format(unspentBonusEffect());
    case 'resetMult':
      return '×' + format(boostMulBase());
    case 'passiveGen':
      if (player.value.fastestInfinity !== null && player.value.fastestInfinity > 0) {
        var b = player.value.fastestInfinity * 10;
        return '每 ' + format(b, 1) + 's 生成 ' + format(E(1)) + ' IP';
      }
      return '等待首次无限';
    case 'skipReset1':
    case 'skipReset2':
    case 'skipReset3':
    case 'skipResetGalaxy':
      return '已激活';
    case 'ipMult':
      return '×' + format(ipMultEffect()) + ' (已购买 ' + getInfinityUpgradeCount('ipMult') + ' 次)';
    case 'ipOffline':
      if (player.value.bestIPPerMin.gt(0))
        return format(player.value.bestIPPerMin.div(2)) + ' IP/min';
      return '无数据';
    default:
      return '';
  }
}
