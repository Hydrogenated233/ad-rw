// 深拷贝
function deepCopyProps(source, target) {
  for (let key in source) {
    if (source.hasOwnProperty(key)) {
      if (
        typeof source[key] === "object" &&
        !(source[key] instanceof ExpantaNum) &&
        source[key] !== null
      ) {
        if (
          !target.hasOwnProperty(key) ||
          target[key] == null ||
          Array.isArray(source[key]) !== Array.isArray(target[key])
        ) {
          target[key] = Array.isArray(source[key]) ? [] : {};
        }
        deepCopyProps(source[key], target[key]);
      } else {
        target[key] = source[key];
      }
    }
  }
}

// 把存档 JSON 中的字符串恢复为 ExpantaNum 对象
function transformToE(object) {
  for (let key in object) {
    if (typeof object[key] === "string" && !new E(object[key]).isNaN()) {
      object[key] = new E(object[key]);
    }
    if (typeof object[key] === "object") {
      transformToE(object[key]);
    }
  }
}

var adrwsave = {
  key: "ad-rw-save",
  startString: "AdRwSaveFormat",
  endString: "EndOfSaveFile",

  steps: [
    { encode: JSON.stringify, decode: JSON.parse },
    { encode: x => new TextEncoder().encode(x), decode: x => new TextDecoder().decode(x) },
    { encode: x => pako.deflate(x), decode: x => pako.inflate(x) },
    { encode: x => Array.from(x).map(i => String.fromCharCode(i)).join(""), decode: x => Uint8Array.from(Array.from(x).map(i => i.charCodeAt(0))) },
    { encode: x => btoa(x), decode: x => atob(x) },
    { encode: x => x.replace(/=+$/g, "").replace(/0/g, "0a").replace(/\+/g, "0b").replace(/\//g, "0c"), decode: x => x.replace(/0b/g, "+").replace(/0c/g, "/").replace(/0a/g, "0") },
    { encode: x => adrwsave.startString + x + adrwsave.endString, decode: x => x.slice(adrwsave.startString.length, -adrwsave.endString.length) },
  ],

  // 把 player 序列化成保存格式
  encode(playerObj) {
    let json = JSON.stringify(playerObj, (key, value) => {
      if (value instanceof ExpantaNum) return value.toString();
      return value;
    });
    return this.steps.reduce((x, f) => f.encode(x), json);
  },

  // 把保存格式反序列化为 player 对象
  decode(str) {
    let json = this.steps.reduceRight((x, f) => f.decode(x), str);
    let obj = JSON.parse(json);
    transformToE(obj);
    return obj;
  },

  save(playerObj) {
    try {
      localStorage.setItem(this.key, this.encode(playerObj));
      return true;
    } catch (e) {
      console.error("保存失败:", e);
      return false;
    }
  },

  load() {
    let str = localStorage.getItem(this.key);
    if (str === null) return null;
    try {
      return this.decode(str);
    } catch (e) {
      console.error("加载失败:", e);
      return null;
    }
  },

  delete() {
    localStorage.removeItem(this.key);
  },

  exportSave(playerObj) {
    return this.encode(playerObj);
  },

  importSave(str) {
    return this.decode(str);
  },
};

// 通知
let notifyEl = null;
let notifyTimeout = null;

function initNotify() {
  notifyEl = document.getElementById("notify");
  if (!notifyEl) {
    notifyEl = document.createElement("div");
    notifyEl.id = "notify";
    notifyEl.classList.add("notify", "hide");
    document.body.appendChild(notifyEl);
  }
}

function showNotify(str) {
  if (!notifyEl) initNotify();
  notifyEl.classList.remove("hide");
  notifyEl.textContent = str;
  clearTimeout(notifyTimeout);
  notifyTimeout = setTimeout(() => {
    notifyEl.classList.add("hide");
  }, 1500);
}
