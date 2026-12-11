// 哔哩哔哩 PC 开发者模式一键开启
// 用法: node C:\Users\Public\bili_dev_on.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const userData = path.join(process.env.APPDATA, "bilibili");

/* ---------- 1. 找客户端 ---------- */
const candidates = [
  "D:\\bilibili\\哔哩哔哩.exe",
  path.join(process.env.LOCALAPPDATA || "", "Programs", "bilibili", "哔哩哔哩.exe"),
  "C:\\Program Files\\bilibili\\哔哩哔哩.exe",
  "C:\\Program Files (x86)\\bilibili\\哔哩哔哩.exe",
];
const exe = candidates.find((p) => p && fs.existsSync(p));
if (!exe) {
  console.error("没找到哔哩哔哩.exe，请手动确认安装位置");
  process.exit(1);
}

/* ---------- 2. 关掉正在运行的客户端 ---------- */
const kill = spawnSync("taskkill", ["/F", "/T", "/IM", path.basename(exe)], { encoding: "utf8" });
const wasRunning = kill.status === 0;
if (wasRunning) sleep(3000);

/* ---------- 3. settings.json 的加密/解密（conf v10 格式） ---------- */
const encKey = md5("biliPc");
const dec = (buf) => {
  const iv = buf.slice(0, 16);
  if (buf.slice(16, 17).toString() !== ":") throw new Error("不是 conf 加密格式");
  const p = crypto.pbkdf2Sync(encKey, iv.toString(), 10000, 32, "sha512");
  const d = crypto.createDecipheriv("aes-256-cbc", p, iv);
  return Buffer.concat([d.update(buf.slice(17)), d.final()]).toString("utf8");
};
const enc = (txt) => {
  const iv = crypto.randomBytes(16);
  const p = crypto.pbkdf2Sync(encKey, iv.toString(), 10000, 32, "sha512");
  const c = crypto.createCipheriv("aes-256-cbc", p, iv);
  return Buffer.concat([iv, Buffer.from(":"), c.update(Buffer.from(txt, "utf8")), c.final()]);
};

const settingsFile = path.join(userData, "settings.json");
let cfg = {};
try {
  cfg = JSON.parse(dec(fs.readFileSync(settingsFile)));
} catch {
  console.error("读 settings.json 失败，请先手动启动一次客户端再运行本脚本");
  process.exit(1);
}
const devPass = cfg.APP_CONFIG_STORE && cfg.APP_CONFIG_STORE.devPass;
if (!devPass) {
  console.error("没找到 devPass 字段，客户端结构可能变了");
  process.exit(1);
}

/* ---------- 4. 写配置 ---------- */
const runtimeFile = path.join(userData, ".runtime");
let rt = {};
try {
  rt = JSON.parse(fs.readFileSync(runtimeFile, "utf8"));
} catch {}
rt.enableDevMode = true;
fs.writeFileSync(runtimeFile, JSON.stringify(rt, null, 2));

fs.copyFileSync(settingsFile, settingsFile + ".bak");
cfg.IS_CONFIG_DEV = true;
cfg.TEMP_DEV_PWD = devPass;
fs.writeFileSync(settingsFile, enc(JSON.stringify(cfg, null, "\t")));

/* ---------- 5. 启动客户端（交给 shell 拉起，避免被父进程带走） ---------- */
const logFile = path.join(userData, "logs", "main.log");
const t0 = Date.now();
const launchOnce = () => {
  spawnSync("explorer.exe", [exe], { windowsHide: true });
  for (let i = 0; i < 24; i++) {
    sleep(500);
    try {
      if (fs.statSync(logFile).mtimeMs > t0) return true; // 日志有新写入 = 客户端真的起来了
    } catch {}
  }
  return false;
};

let ok = launchOnce();
if (!ok) {
  sleep(3000);
  ok = launchOnce();
}

/* ---------- 6. 输出 ---------- */
console.log("");
console.log("  开发者模式: 已开启");
console.log("  客户端: " + (wasRunning ? "已重启" : "已启动") +
  (ok ? "（窗口 3-10 秒内出现）" : "（没确认到启动，请手动双击客户端）"));
console.log("  " + exe);
console.log("");
