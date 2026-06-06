# 3D 交互相册模板

这是一个可复用的 React + Vite 3D 相册模板。你以后只要准备照片和可选音乐，就可以快速生成一个新的交互相册网站。

## 你需要准备什么

照片放到：

```text
public/photos/
```

支持：

```text
jpg / jpeg / png / heic
```

背景音乐可选，放到：

```text
public/music/bg.mp3
```

如果没有 `bg.mp3`，网页不会报错，只是没有背景音乐。

## 一键准备相册

第一次使用先安装依赖：

```bash
npm install
```

然后生成照片索引、压缩图和默认文案：

```bash
npm run prepare:album
```

这个命令会自动生成：

```text
public/photos/1.jpg
public/photos/2.jpg
public/photos/optimized/1.jpg
public/photos/optimized/2.jpg
src/generatedAlbumData.js
```

## 修改照片文案

运行准备命令后，打开：

```text
src/generatedAlbumData.js
```

可以修改每张照片的：

- `title`：标题
- `date`：日期
- `description`：详细文案

## 本地查看

开发模式：

```bash
npm run dev
```

正式构建检查：

```bash
npm run build
```

本地预览正式构建：

```bash
npm run preview
```

## 部署到 Vercel

生产部署：

```bash
npx vercel deploy --prod
```

Vercel 设置：

```text
Framework Preset: Vite
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

## 这个模板包含什么

- Cover Space 封面星河
- Draw Corridor 抽卡长廊
- Interactive Wall 互动照片墙
- Flip Memory Cards 翻卡回忆
- DetailModal 回忆详情弹窗
- ParticleBackground 粒子背景
- optimized 压缩图优先加载
- 原图 fallback
- 无音乐容错
- Vercel 部署配置流程

## 常见问题

如果页面没有照片：

```bash
npm run prepare:album
```

如果出现空卡：

```bash
npm run check:assets
```

如果 HEIC 处理失败：

请在 macOS 上运行脚本，或者先把 HEIC 转成 JPG。

如果没有音乐：

把音乐文件命名为 `bg.mp3`，放进 `public/music/`。不放也可以，页面能正常打开。
