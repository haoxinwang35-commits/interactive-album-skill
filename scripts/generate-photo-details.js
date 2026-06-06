import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const photosDir = path.join(projectRoot, "public", "photos");
const optimizedDir = path.join(photosDir, "optimized");
const manifestPath = path.join(photosDir, ".album-manifest.json");
const generatedDataPath = path.join(projectRoot, "src", "generatedAlbumData.js");

const titles = [
  "这一刻，值得被收藏",
  "星河里的小瞬间",
  "慢慢靠近的回忆",
  "风吹过的午后",
  "温柔在发光",
  "把快乐放大",
  "不想忘记的瞬间",
  "故事还会继续",
];

function detectPhotoCount() {
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (Number.isInteger(manifest.photoCount) && manifest.photoCount > 0) {
        return manifest.photoCount;
      }
    } catch {
      // Fall through to file detection.
    }
  }

  if (!fs.existsSync(optimizedDir)) return 0;

  return fs
    .readdirSync(optimizedDir)
    .filter((fileName) => /^\d+\.jpg$/i.test(fileName))
    .map((fileName) => Number.parseInt(fileName, 10))
    .filter((item) => Number.isFinite(item))
    .sort((left, right) => left - right)
    .reduce((count, photoIndex) => (photoIndex === count + 1 ? photoIndex : count), 0);
}

function buildDetails(photoCount) {
  const dateLabel = new Date().toISOString().slice(0, 7).replace("-", ".");

  return Array.from({ length: photoCount }, (_, index) => {
    const id = index + 1;
    const title = titles[index % titles.length];

    return {
      id,
      title,
      date: dateLabel,
      description: `这是第 ${id} 张照片的回忆文案。你可以在 src/generatedAlbumData.js 里改成自己的文字。`,
    };
  });
}

function writeGeneratedData(photoCount, photoDetails) {
  const source = `export const generatedAlbumData = ${JSON.stringify(
    {
      photoCount,
      photoDetails,
    },
    null,
    2,
  )};\n`;

  fs.writeFileSync(generatedDataPath, source);
}

function main() {
  const photoCount = detectPhotoCount();

  if (photoCount === 0) {
    console.error("没有检测到可用照片。请先运行 npm run prepare:photos。");
    process.exit(1);
  }

  const photoDetails = buildDetails(photoCount);
  writeGeneratedData(photoCount, photoDetails);

  console.log(`已生成 ${photoCount} 条 photoDetails。`);
  console.log("文件：src/generatedAlbumData.js");
}

main();
