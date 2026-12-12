# 赶海啦！

点选水盆里的小动物，三个同类自动消除。七个格子都占满时可以使用剩余撤回次数继续，或重试本关。按住并划动水面能翻出下层的物品。三种道具每关各有三次，键盘数字 1、2、3 分别对应撤回、打乱、吸取，Esc 暂停。

## 启动与构建

使用 Node.js 22.12 或更高版本。运行 `npm ci` 安装依赖。

- `npm run dev` 构建下载包并在端口 3000 启动本地开发服务。
- `npm test` 运行规则、关卡和音效测试。
- `npm run build` 在 dist 生成网页、可独立打开的 ganhai.html 和源码包 ganhai-source.zip。
- `npm run preview` 预览 dist。可直接将 dist 作为静态站点目录。

## 实现

- src/game.js 负责按关号生成布局、三消、洗牌、撤回和存档校验。首关 24 件，此后逐渐增加种类和数量，最多每关 117 件。关号不设固定终点。
- src/models.js 与 src/material.js 定义 12 个三维网格、材质、着色器与姿态。src/render3d.js 使用 Three.js 正交摄影机绘制物品，射线检测拾取。场景边框和沙滩为美术图层。
- src/board.js 负责指针拾取、分层排列及翻找。无硬件 WebGL 2 时使用同一套模型渲染的图集和透明度检测。
- 修改网格后用 `node tools/occlusion.mjs` 重建顶点遮蔽数据。在开发服务的 /tools/models.html 可查看新图集，导出其中 4 × 3 透明画布为 public/art/toys.webp 可同步更新兼容模式与收集槽。
- src/sound.js 使用 Web Audio 合成不同的音效。首次交互才启动音频。
- 进度保存在当前浏览器的 localStorage 中，键名为 ganhai:game:v1。在线和本地文件各有自己的存档。浏览器清理数据、隐私模式或移动离线文件可能导致存档不可用。

字体采用 M PLUS Rounded 1c 的字形子集，许可见 public/art/OFL.txt。Three.js 许可见 public/three-license.txt。
