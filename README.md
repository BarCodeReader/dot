# · Dot（极简异地小灯）

一个极简、浅色、隐蔽的两人专属桌面小组件：平时看起来只是一个安静的浅色圆点按钮，鼠标悬停才显露「想你了」，对方点击时按钮右上角亮起一颗精致的小红点；配合 Chrome / Edge 原生文档画中画（Document Picture-in-Picture），在 Mac 上切到飞书或其它工作软件时也能始终置顶。

## 核心功能

- **极简隐蔽**：暖白浅色系，静止时无文字；仅在有红点且鼠标悬停时显示 `想你了`；下方以极淡小字展示上次时间与今日次数。
- **单次点击回应**：对方点击后，按钮右上角亮起小红点；鼠标悬停可看 `想你了`（红点不消失），点击一下立刻消红点并同时回应对方。
- **离线提醒**：对方没开网页时点击，等对方下次打开会自动恢复小红点，并提示「离开时 · HH:MM」。
- **两种永远置顶形态**：
  1. **macOS 原生迷你浮窗（推荐，`mac-app/Dot.app`）**：`92×92` 无边框圆角悬浮窗（不占 Dock、不抢飞书焦点、跨桌面/全屏置顶、按住可自由拖动），并附带 **Mac 顶部菜单栏状态图标**（实时同步绿点/红点，**左键一键隐藏/显示浮窗**，右键设置专属链接或退出）。
  2. **Chrome / Edge 画中画置顶**：直接打开网页点右上角小窗图标即可使用。
- **零服务器、免登录**：纯静态文件，通过 URL Hash 中的 24 位随机密钥配对（Hash 不会发往服务器日志）。

## 使用 macOS 原生迷你浮窗（`Dot.app`）

1. 双击打开 `mac-app/Dot.app`（支持 Apple Silicon 与 Intel Mac，体积约 540 KB）。
2. 首次启动会弹窗让你粘贴你的专属链接（比如部署在 GitHub Pages 的 `#room=...&role=a` 链接，或直接点「先用本地预览」测试）。
3. 日常操作：
   - **点一下**：发送想念 / 消红点并立刻回应对方
   - **按住拖动**：自由拖到屏幕任意角落（自动记住位置，不会误触发送）
   - **Mac 顶部菜单栏小圆点**：左键点击一键隐藏/呼出浮窗（防社死/投屏模式，隐藏时菜单栏依然同步绿点与红点）；右键菜单栏图标或浮窗可更换链接、重置位置或退出。
4. 如需自行重新编译：
   ```bash
   bash mac-app/build.sh
   ```

## 本地预览

> 注意：Chrome / Edge 仅在 `localhost` 或 `https://` 下启用文档画中画置顶功能，请用本地静态服务器打开，不要直接双击 `index.html`。

```bash
cd /Users/bytedance/Downloads/rl_ground/jkcp
python3 -m http.server 8765
```

然后在 Chrome 或 Edge 中访问 `http://127.0.0.1:8765`，点击「打开」和「新窗口预览」即可在一台电脑上双窗口实测同步、小红点与置顶小窗。

## 3 步部署到 GitHub Pages（全免费）

1. 在 GitHub 新建一个仓库（例如 `dot`），将本目录的 `index.html`、`styles.css`、`app.js` 推送到 `main` 分支：
   ```bash
   git init
   git add index.html styles.css app.js README.md
   git commit -m "init minimal lamp"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
2. 打开仓库的 **Settings → Pages**，`Source` 选择 **Deploy from a branch**，分支选 `main` / `/ (root)`，点击 **Save**。
3. 等待约 1 分钟后打开生成的 `https://<你的用户名>.github.io/<仓库名>/`：
   - 复制并收藏**「你的专属链接」**
   - 把**「发给 TA 的链接」**发给对方收藏即可长期使用。
