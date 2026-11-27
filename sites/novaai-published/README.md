# NovaAI Lab · 发布版本归档

[打开网站](https://novaai-deconstruction-scroll.vercel.app/)

2026-11-27 从线上站点保存的 HTML、JavaScript、CSS、字体和滚动视频，可独立运行。原始 Next.js 工程尚未找到；此目录不包含 React 源组件、构建配置或历史制作文件。

```sh
python3 serve.py
```

请在本目录运行，打开 http://localhost:8092 。部署时也需将本目录作为网站根目录，保留 `_next` 和 `video` 路径。

`serve.py` 提供视频跳转需要的 HTTP Range 支持。普通 `python3 -m http.server` 不支持该功能，可能显示页面却无法按滚动定位视频。
