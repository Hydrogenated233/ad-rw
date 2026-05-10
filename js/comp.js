// @ts-ignore
const tpsTarget = 50;
const __dev_gamespeed=1;
const { createApp, ref, onMounted, onBeforeUnmount } = Vue;

/**
 * @param {Expantanum} a
 * @param {Expantanum} b
 */
function min(a,b){
  return a.lt(b)?a:b
}

/**
 * @param {Expantanum} a
 * @param {Expantanum} b
 */
function max(a,b){
  return a.gt(b)?a:b
}
const app = createApp({
  setup() {
    // ================================================================
    //  常量 / Constants
    // ================================================================
    const MAX_DIMS = 8;
    const START_DIMS = 4;
    const DIM_BASE_COSTS = [E(10), E(100), E("1e4"), E("1e6"), E("1e9"), E("1e13"), E("1e18"), E("1e24")];
    const DIM_PER10_MUL = [E("1e3"), E("1e4"), E("1e5"), E("1e6"), E("1e8"), E("1e10"), E("1e12"), E("1e15")];  // 每 10 个各维度成本乘此项
    const DIM_MUL_BASE = E(2);    // 每 10 个维度倍率翻倍
    const FREQ_BASE = E(1.1245);   // 频率升级基础倍率
    const FREQ_COST_BASE = E(10); // 频率升级成本底数
    const START_ANTIMATTER = E(10);
    const AUTOSAVE_MS = 15000;
    const NOTIFY_DELAY_MS = 1500;

    // ================================================================
    //  玩家默认状态 / Default Player State
    // ================================================================

    function defaultPlayer() {
      return {
        antimatter: START_ANTIMATTER,
        antimatterDimensions:      [E(0),E(0),E(0),E(0),E(0),E(0),E(0),E(0)],
        antimatterDimensionsBought: [E(0),E(0),E(0),E(0),E(0),E(0),E(0),E(0)],
        antimatterDimensionsMul:    [E(1),E(1),E(1),E(1),E(1),E(1),E(1),E(1)],
        countingFreqBought: E(0),
        dimensionBoosts: E(0),
        galaxies: E(0),
      };
    }

    // ================================================================
    //  存档校验 / Save Validation
    // ================================================================

    // 深拷贝一个默认值（创建独立 ExpantaNum 实例，避免引用共享）
    /**
     * @param {any[] | null} val
     */
    function cloneDefault(val) {
      if (val instanceof ExpantaNum) return E(val);
      if (Array.isArray(val)) return val.map(cloneDefault);
      if (typeof val === 'object' && val !== null) {
        var obj = {};
        for (var k in val) { if (val.hasOwnProperty(k)) obj[k] = cloneDefault(val[k]); }
        return obj;
      }
      return val;
    }

    // 在 target[key] 位置写入一个默认值深拷贝
    /**
     * @param {{ [x: string]: any; }} target
     * @param {string} key
     * @param {any} def
     */
    function setDefault(target, key, def) {
      target[key] = cloneDefault(def);
    }

    /**
     * 递归校验 player 对象：补全缺失属性 + 替换非法值
     * @returns {string[]} 被修复的属性路径列表（如 ["antimatter", "antimatterDimensions[1]"]）
     * @param {{ [x: string]: any; }} target
     * @param {{ [x: string]: any; antimatter?: any; antimatterDimensions?: any[]; antimatterDimensionsBought?: any[]; antimatterDimensionsMul?: any[]; countingFreqBought?: any; dimensionBoosts?: any; galaxies?: any; hasOwnProperty?: any; }} defaults
     * @param {string} prefix
     */
    function validatePlayer(target, defaults, prefix) {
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
          // 键缺失 → 补默认值
          setDefault(target, key, def);
          fixed.push(fullPath);
        } else {
          var val = target[key];
          // 检测非法值：null / undefined / NaN / 类型不匹配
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
            // 两者都是普通对象/数组 → 递归校验子属性
            var sub = validatePlayer(val, def, fullPath);
            for (var i = 0; i < sub.length; i++) fixed.push(sub[i]);
          }
        }
      }
      return fixed;
    }

    /**
     * 加载并校验存档 / 导入数据，如有非法值则弹窗提示
     * @returns {object | null} 校验后的存档对象
     * @param {object | null} rawData
     */
    function loadAndValidate(rawData) {
      if (!rawData) return null;
      var fixed = validatePlayer(rawData, defaultPlayer(), '');
      if (fixed.length > 0) {
        showNotify('检测到非法值：' + fixed.join('、') + '，已自动重置为默认值');
      }
      return rawData;
    }

    // ================================================================
    //  初始化玩家 / Initialize Player
    // ================================================================

    var savedData = adrwsave.load();
    var validated = savedData ? loadAndValidate(savedData) : null;
    const player = ref(validated || defaultPlayer());

    // ================================================================
    //  维度工具函数 / Dimension Helpers
    //  索引约定：所有对外函数使用 1-indexed，内部转换
    // ================================================================

    // 获取指定维度（1~4）的状态信息
    /**
     * @param {number} idx
     */
    function getAdimInfos(idx) {
      var i = idx - 1;
      return {
        amount: player.value.antimatterDimensions[i],
        bought: player.value.antimatterDimensionsBought[i],
        multi:  player.value.antimatterDimensionsMul[i],
      };
    }

    // 当前解锁的维度数（提升越多解锁越多，上限 8）
    function maxDims() {
      return Math.min(START_DIMS + player.value.dimensionBoosts.toNumber(), MAX_DIMS);
    }

    // 维度提升为指定维度提供的倍率（累乘：第 N 次提升给 dim 1..N 各 ×2）
    /**
     * @param {number} idx
     */
    function boostMul(idx) {
      var n = player.value.dimensionBoosts.toNumber();
      var affected = Math.max(0, n - (idx - 1));
      return E(2).pow(affected);
    }

    /**
     * 维度倍率：每买 10 个翻倍 × 维度提升加成
     * @param {number} idx
     */
    function AdimMul(idx) {
      var bought = player.value.antimatterDimensionsBought[idx - 1];
      var tenths = bought.div(10).floor();
      return DIM_MUL_BASE.pow(tenths).mul(boostMul(idx));
    }

    // ================================================================
    //  反物质产出 / Antimatter Production
    // ================================================================

    /**
     * 手动获得反物质（每秒）
     *   产出 = 第一维度数量 × 第一维度倍率 × 频率升级倍率 ÷ TPS
     * @param {number} tps
     */
    function gain(tps) {
      var dim1 = getAdimInfos(1);
      var raw = dim1.amount.mul(dim1.multi);
      if (raw.eq(E(0))) return E(0);
      return raw.div(tps).mul(countingFreq()).mul(__dev_gamespeed);
    }

    /**
     * 每个 tick 为指定维度累加产出
     * @param {number} idx
     */
    function AdimTickAdd(idx) {
      if (idx < 0 || idx >= player.value.antimatterDimensions.length) return E(0);
      return player.value.antimatterDimensions[idx]
        .mul(player.value.antimatterDimensionsMul[idx])
        .mul(countingFreq())
        .mul(__dev_gamespeed);
    }

    // ================================================================
    //  维度购买 / Dimension Purchase
    // ================================================================

    /**
     * 单个维度（1~4）的购买成本
     * @param {number} idx
     */
    function AdimCost(idx) {
      var bought = player.value.antimatterDimensionsBought[idx - 1];
      var tenths = bought.div(10).floor();
      return DIM_BASE_COSTS[idx - 1].mul(DIM_PER10_MUL[idx - 1].pow(tenths));
    }

    /**
     * 维度"买至 10"所需的批量成本
     * @param {number} idx
     */
    function AdimCost10(idx) {
      var current = player.value.antimatterDimensionsBought[idx - 1];
      var target = current.mod(10).eq(0)
        ? current.add(10)
        : current.div(10).floor().add(1).mul(10);
      var need = target.sub(current);
      return AdimCost(idx).mul(need);
    }

    /**
     * @param {any} cost
     */
    function canBuy(cost) {
      return player.value.antimatter.gte(cost);
    }

    /**
     * 购买 1 个维度
     * @param {number} idx
     */
    function buyAdim(idx) {
      var cost = AdimCost(idx);
      if (!canBuy(cost)) return;
      player.value.antimatter = player.value.antimatter.sub(cost);
      player.value.antimatterDimensions[idx - 1] = player.value.antimatterDimensions[idx - 1].add(1);
      player.value.antimatterDimensionsBought[idx - 1] = player.value.antimatterDimensionsBought[idx - 1].add(1);
    }

    /**
     * 批量购买维度到下一个 10 的倍数
     * @param {number} idx
     */
    function buyAdim10(idx) {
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
    //  频率升级 / Counting Frequency Upgrades
    //   效果：每个 tick 内所有维度产出乘以 frequency 倍率
    // ================================================================

    function countingFreqPre() {
      return FREQ_BASE.add(player.value.galaxies.mul(0.02));
    }
    function countingFreq() {
      return countingFreqPre().pow(player.value.countingFreqBought);
    }
    function countingFreqCost() {
      return FREQ_COST_BASE.pow(player.value.countingFreqBought.add(3));
    }
    function buyCountingFreq() {
      if (!canBuy(countingFreqCost())) return;
      player.value.antimatter = player.value.antimatter.sub(countingFreqCost());
      player.value.countingFreqBought = player.value.countingFreqBought.add(1);
    }

    /** 尽可能购买全部（维度 8→1 → 计数频率） */
    function buyMax() {
      var changed = true;
      while (changed) {
        changed = false;
        // 从高维度向低维度买
        for (var i = maxDims(); i >= 1; i--) {
          if (canBuy(AdimCost10(i))) {
            buyAdim10(i);
            changed = true;
          }
        }
        // 买计数频率
        if (canBuy(countingFreqCost())) {
          buyCountingFreq();
          changed = true;
        }
      }
    }

    // ================================================================
    //  维度提升 / Dimension Boost
    //   需求达标后重置所有维度和频率，永久提升维度倍率
    // ================================================================

    function boostReqDim() {
      var n = player.value.dimensionBoosts.toNumber();
      if (n < 4) return START_DIMS + n;
      return MAX_DIMS;
    }
    function boostReqAmt() {
      return E(20).add(E(15).mul(max(E(0),player.value.dimensionBoosts.sub(4))))
    }
    function boostAvailable() {
      var dimIdx = boostReqDim() - 1;
      return player.value.antimatterDimensions[dimIdx]
        && player.value.antimatterDimensions[dimIdx].gte(boostReqAmt());
    }
    function buyDimensionBoost() {
      if (!boostAvailable()) return;
      player.value.dimensionBoosts = player.value.dimensionBoosts.add(1);
      // 重置所有维度和频率
      for (var i = 0; i < MAX_DIMS; i++) {
        player.value.antimatterDimensions[i] = E(0);
        player.value.antimatterDimensionsBought[i] = E(0);
        player.value.antimatterDimensionsMul[i] = E(1);
      }
      player.value.countingFreqBought = E(0);
      player.value.antimatter = START_ANTIMATTER;
    }

    /** 下一次提升的效果文字 */
    function boostEffectText() {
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

    function galaxyReqAmt() {
      return E(80).add(player.value.galaxies.mul(60));
    }
    function galaxyAvailable() {
      return player.value.antimatterDimensions[7]
        && player.value.antimatterDimensions[7].gte(galaxyReqAmt());
    }
    function buyGalaxy() {
      if (!galaxyAvailable()) return;
      player.value.galaxies = player.value.galaxies.add(1);
      // 重置：维度、计数频率、维度提升
      for (var i = 0; i < MAX_DIMS; i++) {
        player.value.antimatterDimensions[i] = E(0);
        player.value.antimatterDimensionsBought[i] = E(0);
        player.value.antimatterDimensionsMul[i] = E(1);
      }
      player.value.countingFreqBought = E(0);
      player.value.dimensionBoosts = E(0);
      player.value.antimatter = START_ANTIMATTER;
    }
    // ================================================================

    /**
     * @param {number} num
     */
    function num2chinese(num) {
      var map = ["零","一","二","三","四","五","六","七","八","九"];
      return num < 10 ? map[num] : "no support";
    }

    // ================================================================
    //  存档系统 / Save System
    // ================================================================

    function saveGame() {
      adrwsave.save(player.value);
      showNotify("保存成功");
    }

    function loadGame() {
      var data = adrwsave.load();
      if (data) {
        loadAndValidate(data);
        deepCopyProps(data, player.value);
        showNotify("加载成功");
      } else {
        showNotify("没有找到存档");
      }
    }

    function exportSave() {
      var str = adrwsave.exportSave(player.value);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str).then(function() { showNotify("已复制到剪贴板"); });
      } else {
        var ta = document.createElement("textarea");
        ta.value = str;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        showNotify("已复制到剪贴板");
      }
    }

    function importSave() {
      var str = prompt("请输入存档文本：");
      if (str === null) return;
      try {
        var data = adrwsave.importSave(str);
        if (data) {
          loadAndValidate(data);
          deepCopyProps(data, player.value);
          showNotify("导入成功");
        }
      } catch (e) {
        showNotify("导入失败：格式错误");
      }
    }

    function hardReset() {
      if (prompt('确定要硬重置吗？这将清空所有进度。\n输入"114514"确认。') === "114514") {
        adrwsave.delete();
        Object.assign(player.value, defaultPlayer());
        showNotify("已重置");
      }
    }

    function autoSave() {
      adrwsave.save(player.value);
    }

    // ================================================================
    //  游戏主循环 / Game Tick (50 TPS)
    // ================================================================

    const tick = function() {
      // 每一步先更新当前维度的倍率，再用下一维度的产出补给本维度
      for (var i = 0; i < maxDims(); i++) {
        player.value.antimatterDimensionsMul[i] = AdimMul(i + 1);
        player.value.antimatterDimensions[i] = player.value.antimatterDimensions[i]
          .add(AdimTickAdd(i + 1).div(tpsTarget));
      }
      // 全局反物质由第一维度产出
      player.value.antimatter = player.value.antimatter.add(gain(tpsTarget));
    };

    // ================================================================
    //  页面路由 / Page Routing
    // ================================================================

    const page = ref("game");
    /**
     * @param {any} p
     */
    function switchTo(p) { page.value = p; }

    // ================================================================
    //  生命周期 / Lifecycle
    // ================================================================

    /**
     * @type {number | null | undefined}
     */
    var intervalId = null;
    /**
     * @type {number | null | undefined}
     */
    var autoSaveInterval = null;

    onMounted(function() {
      intervalId = setInterval(tick, 1000 / tpsTarget);
      autoSaveInterval = setInterval(autoSave, AUTOSAVE_MS);
    });

    onBeforeUnmount(function() {
      if (intervalId) clearInterval(intervalId);
      if (autoSaveInterval) clearInterval(autoSaveInterval);
    });

    // ================================================================
    //  模板导出 / Template Exports
    // ================================================================

    return {
      player, tpsTarget,
      // @ts-ignore
      format,
      gain, num2chinese,
      AdimCost, AdimCost10, buyAdim, buyAdim10, getAdimInfos, canBuy, AdimTickAdd,
      countingFreq, countingFreqPre, countingFreqCost, buyCountingFreq, buyMax,
      maxDims, boostReqDim, boostReqAmt, boostAvailable, boostEffectText, buyDimensionBoost,
      galaxyReqAmt, galaxyAvailable, buyGalaxy,
      saveGame, loadGame, exportSave, importSave, hardReset,
      page, switchTo,
    };
  },
});

app.mount("#app");
