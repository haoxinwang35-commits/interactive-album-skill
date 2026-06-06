import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const photosDir = path.join(projectRoot, "public", "photos");
const optimizedDir = path.join(photosDir, "optimized");
const musicPath = path.join(projectRoot, "public", "music", "bg.mp3");
const generatedDataPath = path.join(projectRoot, "src", "generatedAlbumData.js");

function readGeneratedData() {
  const source = fs.existsSync(generatedDataPath)
    ? fs.readFileSync(generatedDataPath, "utf8")
    : "";
  const match = source.match(/["']?photoCount["']?\s*:\s*(\d+)/);

  return {
    photoCount: match ? Number.parseInt(match[1], 10) : 0,
  };
}

function main() {
  const { photoCount } = readGeneratedData();
  const problems = [];

  if (!photoCount) {
    problems.push("src/generatedAlbumData.js 里的 photoCount 为 0。");
  }

  for (let index = 1; index <= photoCount; index += 1) {
    const originalPath = path.join(photosDir, `${index}.jpg`);
    const optimizedPath = path.join(optimizedDir, `${index}.jpg`);

    if (!fs.existsSync(originalPath)) {
      problems.push(`缺少原图索引：public/photos/${index}.jpg`);
    }

    if (!fs.existsSync(optimizedPath)) {
      problems.push(`缺少压缩图：public/photos/optimized/${index}.jpg`);
    }
  }

  if (problems.length > 0) {
    console.error("素材检查失败：");
    problems.forEach((problem) => console.error(`- ${problem}`));
    process.exit(1);
  }

  if (!fs.existsSync(musicPath)) {
    console.warn("没有找到 public/music/bg.mp3。页面仍可运行，只是没有背景音乐。");
  }

  console.log(`素材检查通过：${photoCount} 张照片。`);
}

main();
