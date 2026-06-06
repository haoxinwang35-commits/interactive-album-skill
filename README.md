# Interactive 3D Album Skill

版本：`v1.0.0`

这是一个可分享、可复用、可安装的 Codex Skill，用来快速生成 3D 交互相册网站。你只需要准备照片和可选音乐，Skill 会基于内置模板生成一个 React + Vite + GSAP + CSS 3D 相册项目。

适合做：

- 情侣相册
- 毕业相册
- 旅游相册
- 纪念日相册
- 家庭回忆相册
- 个人作品或回忆相册

## 效果说明

生成的新相册包含 4 个核心场景：

- `Cover Space`：封面星河空间
- `Draw Corridor`：抽卡长廊
- `Interactive Wall`：互动照片墙
- `Flip Memory Cards`：翻卡回忆

同时包含：

- 回忆详情弹窗 `DetailModal`
- 粒子背景 `ParticleBackground`
- 照片 hover、点击、拖动、翻卡交互
- optimized 压缩图优先加载
- 原图 fallback
- 背景音乐按钮
- 无音乐容错
- Vercel 部署支持

## 功能列表

- 自动读取照片
- 支持 `jpg / jpeg / png / heic`
- 按文件名自然排序
- 自动生成 `1.jpg、2.jpg、3.jpg...`
- 自动生成 `public/photos/optimized/`
- 自动生成 `src/generatedAlbumData.js`
- 自动生成每张照片的默认 `photoDetails`
- 默认识别 `public/music/bg.mp3`
- 没有 `bg.mp3` 时页面不报错
- 支持本地构建和 Vercel 上线

## 安装方式

把这个 Skill 放到 Codex 的 skills 目录：

```bash
cp -R interactive-album-skill ~/.codex/skills/interactive-3d-album
```

重启 Codex 或开启新对话后，可以用：

```text
$interactive-3d-album
```

也可以直接复制本仓库里的 `template/` 使用。

## 使用方法

复制模板成新项目：

```bash
cp -R template my-new-album
cd my-new-album
```

安装依赖：

```bash
npm install
```

准备相册资源：

```bash
npm run prepare:album
```

构建检查：

```bash
npm run build
```

本地预览：

```bash
npm run preview
```

## 输入文件要求

照片放到新项目的：

```text
public/photos/
```

支持格式：

```text
jpg / jpeg / png / heic
```

音乐放到：

```text
public/music/bg.mp3
```

音乐是可选的。如果没有 `bg.mp3`，页面仍然能正常运行，只是没有背景音乐。

## 输出结果说明

运行 `npm run prepare:album` 后，会生成：

```text
public/photos/1.jpg
public/photos/2.jpg
public/photos/optimized/1.jpg
public/photos/optimized/2.jpg
public/photos/.album-manifest.json
src/generatedAlbumData.js
```

其中：

- `public/photos/*.jpg` 是排序后的原图索引
- `public/photos/optimized/*.jpg` 是网页优先加载的压缩图
- `src/generatedAlbumData.js` 保存照片数量和每张照片的标题、日期、文案

如果想改文案，编辑：

```text
src/generatedAlbumData.js
```

## Vercel 部署方法

先确保构建成功：

```bash
npm run build
```

然后部署：

```bash
npx vercel --prod
```

如果 Vercel 询问配置，使用：

```text
Framework Preset: Vite
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

## 常见问题

### 页面没有照片

先确认照片在：

```text
public/photos/
```

然后运行：

```bash
npm run prepare:album
```

### 出现空卡或缺图

运行：

```bash
npm run check:assets
```

它会检查原图和 optimized 图片是否齐全。

### HEIC 处理失败

脚本优先使用 macOS 自带的 `sips` 转换 HEIC。请在 macOS 上运行，或者先把 HEIC 转成 JPG。

### 没有背景音乐

这是允许的。没有 `public/music/bg.mp3` 时页面不会报错，只是音乐按钮播放不了。

### Vercel 部署失败

先在本地运行：

```bash
npm run build
```

如果本地 build 成功，再重新执行：

```bash
npx vercel --prod
```

## 项目结构

```text
interactive-album-skill/
├── SKILL.md
├── README.md
├── VERSION
├── usage.md
├── template/
├── scripts/
└── examples/
```

## 小白解释

`template/` 是相册网站的底子。

`prepare:album` 会把照片排好顺序、重命名、压缩，并生成每张照片的默认文案。

`build` 是检查这个网站能不能正式发布。

`vercel --prod` 是把网站发到网上。
