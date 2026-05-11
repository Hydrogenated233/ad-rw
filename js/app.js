// ================================================================
//  主入口 / Main App
// ================================================================
import { player, defaultPlayer, loadAndValidate } from './state.js';
import { deepCopyProps, showNotify, min ,max} from './utils.js';
import * as Dims from './dims.js';
import * as Boosts from './boosts.js';
import * as Inf from './infinity.js';

// ================================================================
//  常量 / Constants
// ================================================================
var tpsTarget = 50;
var __dev_gamespeed = 1;
var AUTOSAVE_MS = 15000;
var INFINITY = Inf.INFINITY;

// ================================================================
//  Vue 应用 / Vue Application
// ================================================================
var { createApp, ref, onMounted, onBeforeUnmount } = Vue;

var app = createApp({
  setup: function () {
    // 初始化玩家
    var savedData = adrwsave.load();
    var validated = savedData ? loadAndValidate(savedData) : null;
    if (!player.value || (validated && player.value !== validated)) {
      Object.assign(player.value, validated || defaultPlayer());
    } else if (!validated) {
      Object.assign(player.value, defaultPlayer());
    }

    // ================================================================
    //  游戏主循环 / Game Tick
    // ================================================================
    var tick = function () {
      // 从上往下更新维度倍率 + 产量
      for (var i = 7; i >= 0; i--) {
        player.value.antimatterDimensionsMul[i] = Dims.AdimMul(i + 1);
        if (i < 7) {
          player.value.antimatterDimensions[i] = player.value.antimatterDimensions[i]
            .add(Dims.AdimTickAdd(i + 1).div(tpsTarget).mul(__dev_gamespeed));
        }
      }
      player.value.antimatter = player.value.antimatter.add(Dims.gain(tpsTarget).mul(__dev_gamespeed / tpsTarget));
      if (!player.value.InfinityBreaked) {
        player.value.antimatter = min(player.value.antimatter, INFINITY);
      }
      // 时间追踪
      player.value.totalTimePlayed += __dev_gamespeed / tpsTarget;
      player.value.thisInfinityTime += __dev_gamespeed / tpsTarget;
      // 被动无限点生成
      if (Inf.hasInfinityUpgrade('passiveGen') && player.value.fastestInfinity !== null && player.value.fastestInfinity > 0) {
        var pgDiv = max(E(1), E(player.value.fastestInfinity * 10));
        player.value.infinityPoints = player.value.infinityPoints.add(
            E(1).mul(__dev_gamespeed / tpsTarget).div(pgDiv)
        );
      }
    };

    // ================================================================
    //  存档系统 / Save System
    // ================================================================
    function saveGame() { adrwsave.save(player.value); showNotify("保存成功"); }
    function exportSave() {
      var str = adrwsave.exportSave(player.value);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str).then(function () { showNotify("已复制到剪贴板"); });
      } else {
        var ta = document.createElement("textarea");
        ta.value = str; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        document.execCommand("copy"); ta.remove();
        showNotify("已复制到剪贴板");
      }
    }
    function importSave() {
      var str = prompt("请输入存档文本：");
      if (str === null) return;
      try {
        var data = adrwsave.importSave(str);
        if (data) { loadAndValidate(data); deepCopyProps(data, player.value); showNotify("导入成功"); }
      } catch (e) { showNotify("导入失败：格式错误"); }
    }
    function hardReset() {
      if (prompt('确定要硬重置吗？这将清空所有进度。\n输入"114514"确认。') === "114514") {
        adrwsave.delete();
        Object.assign(player.value, defaultPlayer());
        showNotify("已重置");
      }
    }
    function autoSave() { adrwsave.save(player.value); }

    // ================================================================
    //  页面路由 / Page Routing
    // ================================================================
    var page = ref("game");
    var hoveredUpgrade = ref(null);
    function switchTo(p) { page.value = p; }

    // ================================================================
    //  生命周期 / Lifecycle
    // ================================================================
    var intervalId, autoSaveInterval, keyHandler;
    onMounted(function () {
      intervalId = setInterval(tick, 1000 / tpsTarget);
      autoSaveInterval = setInterval(autoSave, AUTOSAVE_MS);
      keyHandler = function (e) {
        var k = e.key;
        if (k >= '1' && k <= '8') {
          var idx = parseInt(k, 10);
          if (e.shiftKey) Dims.buyAdim10(idx);
          else Dims.buyAdim(idx);
        } else if (k === 'm' || k === 'M') {
          Dims.buyMax();
        } else if (k === 'd' || k === 'D') {
          Boosts.buyDimensionBoost();
        } else if (k === 'g' || k === 'G') {
          Boosts.buyGalaxy();
        } else if (k === 'c' || k === 'C') {
          if (player.value.antimatter.gte(E(2).pow(1024))) Inf.doInfinity();
        }
      };
      document.addEventListener('keydown', keyHandler);
    });
    onBeforeUnmount(function () {
      if (intervalId) clearInterval(intervalId);
      if (autoSaveInterval) clearInterval(autoSaveInterval);
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
    });

    // ================================================================
    //  模板导出 / Template Exports
    // ================================================================
    return {
      player, tpsTarget,
      // @ts-ignore
      format,
      gain: Dims.gain,
      num2chinese: function (n) {
        var map = ["零","一","二","三","四","五","六","七","八","九"];
        return n < 10 ? map[n] : "no support";
      },
      AdimCost: Dims.AdimCost,
      AdimCost10: Dims.AdimCost10,
      buyAdim: Dims.buyAdim,
      buyAdim10: Dims.buyAdim10,
      getAdimInfos: Dims.getAdimInfos,
      canBuy: Dims.canBuy,
      AdimTickAdd: Dims.AdimTickAdd,
      countingFreq: Dims.countingFreq,
      countingFreqPre: Dims.countingFreqPre,
      countingFreqCost: Dims.countingFreqCost,
      buyCountingFreq: Dims.buyCountingFreq,
      buyMax: Dims.buyMax,
      maxDims: Dims.maxDims,
      boostReqDim: Boosts.boostReqDim,
      boostReqAmt: Boosts.boostReqAmt,
      boostAvailable: Boosts.boostAvailable,
      boostEffectText: Boosts.boostEffectText,
      buyDimensionBoost: Boosts.buyDimensionBoost,
      galaxyReqAmt: Boosts.galaxyReqAmt,
      galaxyAvailable: Boosts.galaxyAvailable,
      buyGalaxy: Boosts.buyGalaxy,
      infinityPointsGain: Inf.infinityPointsGain,
      doInfinity: Inf.doInfinity,
      INFINITY_UPGRADES: Inf.INFINITY_UPGRADES,
      hasInfinityUpgrade: Inf.hasInfinityUpgrade,
      canBuyInfinityUpgrade: Inf.canBuyInfinityUpgrade,
      buyInfinityUpgrade: Inf.buyInfinityUpgrade,
      getUpgradeCurrentEffect: Inf.getUpgradeCurrentEffect,
      getUpgradeCost: Inf.getUpgradeCost,
      getInfinityUpgradeCount: Inf.getInfinityUpgradeCount,
      hoveredUpgrade,
      saveGame: saveGame,
      loadGame: function () {
        var data = adrwsave.load();
        if (data) { loadAndValidate(data); deepCopyProps(data, player.value); showNotify("加载成功"); }
        else showNotify("没有找到存档");
      },
      exportSave: exportSave,
      importSave: importSave,
      hardReset: hardReset,
      page: page,
      switchTo: switchTo,
    };
  },
});

app.mount("#app");
