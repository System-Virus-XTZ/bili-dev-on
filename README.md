# bili-dev-on

哔哩哔哩 PC 客户端「开发者模式」一键开启脚本（Windows / Node.js）。

## 用法

```sh
node bili_dev_on.js
```

脚本会：

1. 自动探测客户端安装路径（`D:\bilibili`、`%LOCALAPPDATA%\Programs\bilibili`、`Program Files` 等）
2. 关闭正在运行的客户端
3. 解密 `%APPDATA%\bilibili\settings.json`（AES-256-CBC + PBKDF2，key 由 `md5("biliPc")` 派生）
4. 写入 `IS_CONFIG_DEV = true` 与 `TEMP_DEV_PWD`（取自配置里的 `devPass`），并置 `.runtime` 的 `enableDevMode = true`
5. 备份原配置为 `settings.json.bak`，重启客户端

## 注意

- 第一次使用前请**手动启动一次**客户端，让 `settings.json` 生成
- 会**强制结束**（`taskkill /F /T`）正在运行的客户端进程
- 端口占用 / 日志路径：`%APPDATA%\bilibili\logs\main.log`

## 免责

仅用于本地调试与学习。修改客户端配置可能违反其服务条款，使用风险自负。
