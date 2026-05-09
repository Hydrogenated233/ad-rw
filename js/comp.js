// @ts-ignore
const tpsTarget = 50;
const { createApp, ref, onMounted, onBeforeUnmount } = Vue;
const app = createApp({
  setup() {
    let intervalId = null;

    function defaultPlayer() {
      return {
        antimatter: E(10),
        antimatterDimensions: [E(0), E(0), E(0), E(0)],
        antimatterDimensionsBought: [E(0), E(0), E(0), E(0)],
        antimatterDimensionsMul: [E(1), E(1), E(1), E(1)],
      };
    }

    // 加载存档
    let savedPlayer = null;
    let savedData = adrwsave.load();
    if (savedData) savedPlayer = savedData;

    const player = ref(savedPlayer || defaultPlayer());

    // ---------- 存档 ----------
    function saveGame() {
      adrwsave.save(player.value);
      showNotify("保存成功");
    }
    function loadGame() {
      let data = adrwsave.load();
      if (data) {
        deepCopyProps(data, player.value);
        showNotify("加载成功");
      } else {
        showNotify("没有找到存档");
      }
    }
    function exportSave() {
      let str = adrwsave.exportSave(player.value);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str).then(() => showNotify("已复制到剪贴板"));
      } else {
        let ta = document.createElement("textarea");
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
      let str = prompt("请输入存档文本：");
      if (str === null) return;
      try {
        let data = adrwsave.importSave(str);
        if (data) {
          deepCopyProps(data, player.value);
          showNotify("导入成功");
        }
      } catch (e) {
        showNotify("导入失败：格式错误");
      }
    }
    function hardReset() {
      if (prompt(`确定要硬重置吗？这将清空所有进度。
输入"114514"确认。`)=="114514") {
        adrwsave.delete();
        Object.assign(player.value, defaultPlayer());
        showNotify("已重置");
      }
    }
    function autoSave() {
      adrwsave.save(player.value);
    }
    let autoSaveInterval = null;

    // ---------- 游戏逻辑 ----------
    function getAdimInfos(idx) {
      return {
        amount: player.value.antimatterDimensions[idx - 1],
        bought: player.value.antimatterDimensionsBought[idx - 1],
        multi: player.value.antimatterDimensionsMul[idx - 1],
      };
    }
    function gain(tps) {
      let finalGain = E(0);
      finalGain = finalGain.add(getAdimInfos(1).amount.mul(getAdimInfos(1).multi));
      if (finalGain.eq(E(0))) return E(0);
      return finalGain.div(tps);
    }
    function num2chinese(num) {
      const chnNumChar = ["零","一","二","三","四","五","六","七","八","九"];
      return num < 10 ? chnNumChar[num] : "no support";
    }
    function AdimCost(idx) {
      let basic=[
        E(10),E(100),E("1e5"),E("1e10"),
      ]
      let __amount=player.value.antimatterDimensionsBought[idx-1];
      let __tens=__amount.div(10).floor()
      return basic[idx-1].mul(E(10).pow(__tens));
    }
    function AdimCost10(idx) {
      const current = player.value.antimatterDimensionsBought[idx - 1];
      let target;
      if (current.mod(10).eq(0)) {
        target = current.add(10);
      } else {
        target = current.div(10).floor().add(1).mul(10);
      }
      const need = target.sub(current);
      const unitCost = AdimCost(idx);
      return unitCost.mul(need);
    }
    function canBuy(cost) {
      return player.value.antimatter.gte(cost)
    }
    function buyAdim(idx) {
      if (canBuy(AdimCost(idx))) {
        player.value.antimatter = player.value.antimatter.sub(AdimCost(idx));
        player.value.antimatterDimensions[idx - 1] = player.value.antimatterDimensions[idx - 1].add(1);
        player.value.antimatterDimensionsBought[idx - 1] = player.value.antimatterDimensionsBought[idx - 1].add(1);
      }
    }
    function buyAdim10(idx) {
      const current = player.value.antimatterDimensionsBought[idx - 1];
      let target;
      if (current.mod(10).eq(0)) {
        target = current.add(10);
      } else {
        target = current.div(10).floor().add(1).mul(10);
      }
      while (player.value.antimatterDimensionsBought[idx - 1].lt(target) && canBuy(AdimCost(idx))) {
        buyAdim(idx);
      }
    }
    function AdimMul(idx){
      let __amount=player.value.antimatterDimensionsBought[idx-1];
      let __tens=__amount.div(10).floor()
      return E(2).pow(__tens)
    }
    function AdimTickAdd(idx){
      if (idx < 0 || idx >= player.value.antimatterDimensions.length) return E(0)
      return player.value.antimatterDimensions[idx].mul(player.value.antimatterDimensionsMul[idx]);
    }
    const tick = () => {
      for(let i=1;i<=4;i++){
          player.value.antimatterDimensionsMul[i-1]=AdimMul(i)
          player.value.antimatterDimensions[i-1]=player.value.antimatterDimensions[i-1].add(
          AdimTickAdd(i).div(tpsTarget)
        )
      }
      player.value.antimatter = player.value.antimatter.add(gain(tpsTarget));
    };

    // ---------- 页面切换 (Vue v-if) ----------
    const page = ref("game");
    function switchTo(p) { page.value = p; }

    onMounted(() => {
      intervalId = setInterval(tick, 1000 / tpsTarget);
      autoSaveInterval = setInterval(autoSave, 15000);
    });
    onBeforeUnmount(() => {
      if (intervalId) clearInterval(intervalId);
      if (autoSaveInterval) clearInterval(autoSaveInterval);
    });

    return {
      player,tpsTarget,
      // @ts-ignore
      format,
      gain, num2chinese,
      AdimCost,AdimCost10,buyAdim,buyAdim10,getAdimInfos, canBuy,AdimTickAdd,
      saveGame, loadGame, exportSave, importSave, hardReset,
      page, switchTo,
    };
  },
});

app.mount("#app");
