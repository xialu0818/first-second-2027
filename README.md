# Beyond 2026 · 越过时间

一座黄金天文钟，一次星际坍缩，和写给 2027 的心愿。打开页面，亲手拨动时针，或坐下来看一场 45 秒的跨年短片。

![天文钟首页](docs/home.jpg)

## 从这里开始

- 双击单文件版 `release/Beyond-2026.html`，可以离线播放。浏览器仍需允许摄像头才能识别手势。
- 开发时打开整个项目文件夹。可在根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，然后访问 <http://127.0.0.1:8000/>。这里只是本机预览静态文件。
- GitHub Pages 或 Cloudflare Pages 可以直接发布网站。把发布包解压，保持 `index.html`、`src/`、`assets/`、`shaders/`、`models/` 和 `vendor/` 在同一级。不需要服务器程序、数据库、账户或 API 密钥。
- 公开部署后，打开设置，选择「分享此作品」即可保存访问二维码。网址不变，原码可继续使用。单文件版分享时需要填写已上线的作品网址。

## 四种体验

| 模式 | 操作 |
| --- | --- |
| 开启时间之旅 | 观看完整动画。移动鼠标或轻触画面显示控制栏。空格暂停，R 重播，M 静音，F 全屏，Esc 返回。 |
| 手势模式 | 使用前置摄像头，张掌唤醒、食指画圈、拇指食指捏合、握拳、双掌分开、最后比心。每段转换完成后再做下一个动作。可随时改用按钮。 |
| 许下心愿 | 填写名字、想放下的事情和新年期许。可以只填其中一项，也可以选择记在这台设备上。 |
| 跨年现场 | 以北京时间 2027 年 1 月 1 日 00:00 为目标。请提前进入、校准设备时间、保持前台并开启声音。最后 18 秒自动开场，最后 10 秒倒数。中途加入会追上进度，跨年后可以重温。 |

**彩蛋**　年份成形后，在普通播放或心愿播放画面长按 2027 三秒。时间会逆流。真实倒计时期间不会触发。

![新年祝福](docs/2027.jpg)

## 隐私与设备

- 手部识别使用随项目提供的 MediaPipe 模型。只有主动同意才请求视频权限，不请求麦克风。视频在设备上处理，退出手势模式、关闭摄像头或切到后台时停止采集。
- 推荐用支持 WebGL 2 的浏览器在 HTTPS 站点或 localhost 上运行手势识别。部分内置浏览器不提供相机或全屏权限。双击源码首页时使用触控模式，需要本机相机时请使用独立版或本机预览地址。
- 收礼链接的 `#g=` 片段编码了名字和新年愿望，未加密。拿到链接或二维码的人都能读取，避免填写敏感内容。告别 2026 的文字不写入链接。取消「在本机记住」即移除此站点的本地草稿。
- 动画含强光、运动和低频音效。设置中可减弱闪光及镜头运动并调整音量。默认根据帧率调节画质，WebGL 2 不可用时显示简化动画。计时依赖设备系统时钟及浏览器调度，无法做到不同设备间的硬件级同步。

## 开发

- `src/app.js` 管理模式、时间、音轨、心愿、分享和倒放。日期在 `midnight` 常量中。
- `src/cosmos.js` 生成钟表、齿轮、星轨、碎片和粒子。 `shaders/scene.js` 包含 GLSL 材质、引力透镜、景深运动、六种烟花与后期辉光。
- `src/renderer.js` 提供 WebGL 渲染和轻量回退。 `src/gestures.js` 管理手部跟踪。修改外观请编辑 `src/style.css`。
- `python tools/build.py` 只用 Python 标准库即可重新生成本机纹理缓存、独立 HTML 和静态站 ZIP。不要手动修改生成的文件。发布包不包含离线构建和视频工具。
- 包含工具的源码版可运行 `node tests/check.cjs`。如需重新制作纹理、配乐和视频，请阅读 [离线制作说明](docs/production.md)。

## 鸣谢

[MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) 0.10.14（Apache 2.0），[Hand Landmarker 模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4（MIT），[Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel)（SIL OFL）。随附许可见 `vendor/`。