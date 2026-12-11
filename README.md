# 借形 · 07号节点（表里双界原创 IP 官网）

围绕第二版浓缩短片《借形：07号节点》重构的双界叙事官网。首页（`index.html`）以钟澈人物特写开场，衔接四幕觉醒序章、带 `NODE-07` 锚锁图层的三维母湖解剖、双向利用到平等立约的人物关系、4 分钟概念短片分镜画廊、“表界旧日常”衣橱档案及剧情衍生周边企划。

## 页面结构

首页采用暖墨黑、象牙白与暗酒红，思源宋体标题、思源黑体正文均自托管。全幅人物特写 → 简介与四幅切换画面 → 三维双界地图 → 人物小传 → 衣橱与练舞影像。周边与设定档案默认折叠。

地图保留旋转、地点选择和锚锁图层，并提供《地心失落生态探险》的独立试玩链接；网页不预载小游戏。WebGL 不可用时保留静态导览，减少动态效果时停止首屏视频。

## 文件

| 文件 | 用途 |
| --- | --- |
| index.html / world.css | 世界首页与响应式排版 |
| world.js | 故事画面切换、地点内容、设定图弹层与 Three.js 按需加载 |
| world-map.js | 浮岛与石坛的 Three.js 示意模型、旋转、地标选择与离屏暂停 |
| scene-audio.js / scene-audio.css | 首页和衣帽间共用的场景选曲与双播放器淡入淡出 |
| wardrobe.html / wardrobe.css / wardrobe.js | 六套完整造型切换与设定图查看 |
| scripts/compose-scores.py | 四段原创环境配乐草稿的生成源代码，需要 numpy 与 ffmpeg |
| scripts/check-audio.cjs / scripts/check-wardrobe.cjs | 异步音频与换装状态回归检查 |

Three.js 0.185.1 采用本机已有安装中的固定版本，保存在 assets/vendor/three-r185/，同时附带 MIT LICENSE。没有运行时 CDN 或新增 npm 安装要求。showcase.js 与 style.css 保留为前版实现参考，新首页不再加载它们。

## 场景音乐

每次访问均默认静音，音频不自动加载；滚动、点链接、换装和选择曲目都不会开启声音。必须点击“开启声音”。

| 曲目 | 对应场景 | 当前材料 |
| --- | --- | --- |
| 母湖 · 潮汐微光 | 母湖、序章与人物关系 | 32 秒循环配乐草稿，延音与三音呼唤动机 |
| 石坛 · 地脉之下 | 湖心石坛与故事危机 | 32 秒循环配乐草稿，低频脉动与不稳定和声 |
| 神殿 · 林间回声 | 远古神殿与荧光菌林 | 32 秒循环配乐草稿，疏朗钟音与悬置和声 |
| 衣帽间 · 私语 | 世界之外、换装房间 | 32 秒循环配乐草稿，较温暖的柔和音色 |
| Stay Where the Light Is | 手动选择角色个人曲 | 用户原有歌曲，保留源文件 |

四段新音乐是程序合成的环境配乐初稿，不是音乐生成服务输出的完整编曲歌曲；没有使用外部录音或采样，生成源码保留以便调整。后续可直接替换 assets/scores/ 下的音频文件。

选择“跟随场景”后，开启的音乐随章节与地标切换；手动选曲后保留所选曲目。切换使用约 850ms 等功率淡入淡出。有声视频开始时关闭场景音乐；重新开启音乐会暂停有声视频。首屏静音视频不受影响。切到后台或离开页面时停止音乐，不自动恢复。

## 内容与资产来源

实际采用并核对的原稿位于同一 Vault 的 spaces/学习笔记/微专业/原创IP项目：

- 00 项目入口.md、02 故事开发.md、03 世界与人物.md。
- 人物小传_钟澈.md、人物小传_滴哩哩.md、05 场景与关键帧.md。
- 网页动效与审美参考.md，以及首屏原型 / 第二页原型中的交互参考代码。

首页文字为这些材料的网页适配摘要；没有把其他游戏原型中的新增样本或玩法写成故事正典，也没有声称全文展示完整剧本。

assets/world/ 的两张场景图来自项目四件套定稿目录中的“浮空石岛秘境湖”和“远古神殿与荧光菌林”。图片缩小并转换为 WebP，保留源图已有标记，原稿与原始图均未修改。

assets/wardrobe/ 来自用户提供的“钟澈换装参考”：6 张全身像、6 张正背及面部设定、6 张缩略图，合计约 1.35 MB。当前实现是整套成图切换，不支持单件衣物拼装。

## 本地预览和检查

在本目录运行：

~~~powershell
python -m http.server 8766 --bind 127.0.0.1
~~~

打开 http://127.0.0.1:8766/index.html#cover，从世界入口开始。GitHub Pages 仍可从 main 根目录发布，所有站点资源使用相对路径。

~~~powershell
node scripts/check-audio.cjs scene-audio.js
node scripts/check-wardrobe.cjs wardrobe.js
~~~

发布：提交到 main 并推送后，由 GitHub Pages 发布根目录。

参考：[Scrolltide Hushfall](https://www.scrolltide.co/templates/hushfall)、[Three.js 官方文档](https://threejs.org/docs/)。

字体：Noto Serif SC / Noto Sans SC（SIL Open Font License 1.1），许可随 assets/fonts/ 提供。scripts/fetch-fonts.py 可按当前页面与脚本文字重新生成字形子集。
