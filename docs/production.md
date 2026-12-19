# 制作与复现

开发时修改源文件，在项目根目录运行 `python tools/build.py` 生成发布包和独立版。网页本身不运行 Python。若只想修改首页文案或手势，无需重新渲染视频。

## 拆分文件

- 页面从 `index.html` 引用源码。本地双击时，浏览器可能限制读取纹理，`assets/file-textures.js` 是构建时生成的同源后备数据。
- 通过 HTTPS 或 localhost 访问时，只有在同意使用摄像头之后才载入手部模型和 WASM。独立单文件包含这部分资源，因此文件更大。
- 本地草稿使用 localStorage，分享链接没有云端保存和撤回功能。在公开发布前请替换个性化测试数据。

## 视频工具

以下命令适用于这次制作使用的 Windows 环境。需要 Python、Node.js、FFmpeg、OpenGL 4.3、支持 H.264 NVENC 的显卡以及系统字体 Garamond Italic 和华文宋体。没有 NVIDIA 编码器时，可修改 `tools/film.py` 的视频编码参数。工具将中间文件写入项目同级的 `Beyond-Work`，重新运行会覆盖同名中间文件。

```powershell
python -m pip install numpy Pillow scipy moderngl
node tools/export.cjs
python tools/engrave.py
python tools/score.py
ffmpeg -i ../Beyond-Work/soundtrack.wav -c:a libmp3lame -b:a 192k assets/time.mp3
python tools/build.py
python tools/film.py
python tools/film.py movie
python tools/film.py movie portrait
ffmpeg -i ../Beyond-Work/wide.mp4 -i ../Beyond-Work/soundtrack.wav -c:v copy -c:a aac -b:a 320k -movflags +faststart Beyond-2026-4K60.mp4
ffmpeg -i ../Beyond-Work/vertical.mp4 -i ../Beyond-Work/soundtrack.wav -c:v copy -c:a aac -b:a 256k -movflags +faststart Beyond-2026-Vertical-60.mp4
```

第 8 秒开始十秒倒数，第 18 秒发生第一次爆发。第 27.5 秒进入数字点亮和烟花段，第 35 秒出现祝福。视频与网页共用几何和着色器，视频另有多采样、结尾排版和淡出。
