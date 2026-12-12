# 借形 · 07号节点（表里双界原创 IP 官网）

网站采用单页叙事。全幅人物特写 → 钟澈入场视频 → 全屏剧情画面 → 世界片段与游戏入口 → 人物小传 → 六套造型 → 变装与练舞视频 → 周边。

剧情与衣橱使用原生页面滚动切换，保留手动选择和大图查看。旧 wardrobe.html 链接自动转入主页衣橱。第四屏支持横向拖动、左右旋转与复位，隐藏角度条。

中文采用 Adobe 思源黑体 CN 的 Regular 和 Medium 子集。修改文案后用 scripts/fetch-fonts.py 重新生成子集，源文件准备见脚本说明。

## 文件

| 文件 | 用途 |
| --- | --- |
| index.html / world.css | 世界首页与响应式排版 |
| world.js | 故事画面切换、地点内容与设定图弹层 |
| scene-orbit.js | 转台视频按需载入、拖拽定位与旋转按钮 |
| world-map.js | 原版示意模型，保留源文件，当前页面不再加载 |
| scene-audio.js / scene-audio.css | 首页和衣帽间共用的场景选曲与双播放器淡入淡出 |
| wardrobe.js | 六套完整造型切换与设定图查看 |
| scripts/compose-scores.py | 四段原创环境配乐草稿的生成源代码，需要 numpy 与 ffmpeg |
| scripts/check-audio.cjs / scripts/check-wardrobe.cjs | 异步音频与换装状态回归检查 |

Three.js 0.185.1 采用本机已有安装中的固定版本，保存在 assets/vendor/three-r185/，同时附带 MIT LICENSE。没有运行时 CDN 或新增 npm 安装要求。showcase.js 与 style.css 保留为前版实现参考，新首页不再加载它们。

## 场景音乐

首屏默认尝试播放 Dreamy，第二幕入场切换至 Underearth，第三幕剧情切换至 Stay Where the Light Is。若浏览器限制有声自动播放，在首次点击页面或主动开启声音后播放当前场景音乐。手动关声后切换章节保持静音。

| 曲目 | 对应场景 | 当前材料 |
| --- | --- | --- |
| 母湖 · 潮汐微光 | 母湖、序章与人物关系 | 32 秒循环配乐草稿，延音与三音呼唤动机 |
| 石坛 · 地脉之下 | 湖心石坛与故事危机 | 32 秒循环配乐草稿，低频脉动与不稳定和声 |
| 神殿 · 林间回声 | 远古神殿与荧光菌林 | 32 秒循环配乐草稿，疏朗钟音与悬置和声 |
| 衣帽间 · 私语 | 世界之外、换装房间 | 32 秒循环配乐草稿，较温暖的柔和音色 |
| Stay Where the Light Is | 手动选择角色个人曲 | 用户原有歌曲，保留源文件 |

四段新音乐是程序合成的环境配乐初稿，不是音乐生成服务输出的完整编曲歌曲；没有使用外部录音或采样，生成源码保留以便调整。后续可直接替换 assets/scores/ 下的音频文件。

选择“跟随场景”后，开启的音乐随章节与地标切换；手动选曲后保留所选曲目。切换使用约 850ms 等功率淡入淡出。练舞和变装视频播放时暂停配乐，视频暂停或结束后恢复。首屏横向跟随使用原视频整帧，纵向跟随平滑移动整幅画面，减少动态效果时保持静止。切到后台或离开页面时停止音乐，不自动恢复。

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

字体：Adobe Source Han Sans CN（SIL Open Font License 1.1），许可随 assets/fonts/ 提供。scripts/fetch-fonts.py 可按当前页面与脚本文字重新生成字形子集。

第三屏的四幅画面支持左键下一张、右键上一张，右下角可放大。画面使用 liquid.js 实现 WebGL 液态位移转场，灵感来自 [Liquid Distortion](https://tympanus.net/Development/LiquidDistortion/)。开启减少动态效果或 WebGL 不可用时直接切换。

## 场景与周边素材

新素材来自用户提供的 `06_周边设计` 文件夹：场景图、场景360度.mp4、摆件、项链、钥匙扣。三张周边图以 WebP 完整构图展示，场景图按需放大。视频为5.2秒、25fps的转台环绕画面，不是球面全景视频；不支持改变素材已有的上下视角。为反向拖拽定位，将视频转为1280×720的逐帧关键帧版本并移除音轨，保存于 assets/merch/scene-orbit.mp4；首帧作为静态后备图。原始文件未修改。
