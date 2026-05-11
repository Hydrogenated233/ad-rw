// ================================================================
// 工具函数 / Utilities
// ================================================================

/**
 * @param {ExpantaNum} a
 * @param {ExpantaNum} b
 */
export function min(a, b) {
  return a.lt(b) ? a : b;
}

/**
 * @param {ExpantaNum} a
 * @param {ExpantaNum} b
 */
export function max(a, b) {
  return a.gt(b) ? a : b;
}

/**
 * 数字转中文 (1-9)
 * @param {number} num
 */
export function num2chinese(num) {
  var map = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  return num < 10 ? map[num] : "no support";
}

/**
 * 显示通知
 * @param {string} msg
 */
export function showNotify(msg) {
  var el = document.getElementById("notify");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hide");
  setTimeout(function () { el.classList.add("hide"); }, 1500);
}

/**
 * 深拷贝属性
 * @param {object} src
 * @param {object} dst
 */
export function deepCopyProps(src, dst) {
  for (var k in src) {
    if (!src.hasOwnProperty(k)) continue;
    var v = src[k];
    if (v instanceof ExpantaNum) {
      dst[k] = E(v);
    } else if (Array.isArray(v)) {
      dst[k] = v.map(function (x) {
        return x instanceof ExpantaNum ? E(x) : x;
      });
    } else if (typeof v === 'object' && v !== null) {
      dst[k] = {};
      deepCopyProps(v, dst[k]);
    } else {
      dst[k] = v;
    }
  }
}
