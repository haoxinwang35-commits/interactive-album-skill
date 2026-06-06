# Usage

## 1. 复制模板成新项目

在你想放新相册的位置复制：

```bash
cp -R interactive-album-skill/template my-new-album
cd my-new-album
```

也可以让 Codex 帮你复制，并指定新项目名字。

## 2. 放照片

把照片放到：

```text
public/photos/
```

支持：

```text
jpg / jpeg / png / heic
```

不要手动放进：

```text
public/photos/optimized/
```

这个目录由脚本自动生成。

## 3. 放音乐

如果有背景音乐，把音乐命名为：

```text
bg.mp3
```

放到：

```text
public/music/bg.mp3
```

如果没有音乐，可以不放，页面不会报错。

## 4. 安装依赖

```bash
npm install
```

## 5. 生成相册资源

```bash
npm run prepare:album
```

这个命令会自动：

- 检查照片
- 按顺序重命名
- 生成 optimized 图片
- 生成 `photoDetails`
- 检查音乐是否存在

## 6. 构建检查

```bash
npm run build
```

成功后说明项目可以正式发布。

## 7. 本地预览

```bash
npm run preview
```

## 8. 部署到 Vercel

```bash
npx vercel --prod
```

如果 Vercel 提问，使用：

```text
Framework Preset: Vite
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

## 9. 修改照片文案

运行 `npm run prepare:album` 后，打开：

```text
src/generatedAlbumData.js
```

修改每张照片的标题、日期和文案。
