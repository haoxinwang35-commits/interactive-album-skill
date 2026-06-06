import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const photosDir = path.join(projectRoot, "public", "photos");
const optimizedDir = path.join(photosDir, "optimized");
const manifestPath = path.join(photosDir, ".album-manifest.json");
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".heic"]);
const optimizedWidth = 1200;

function naturalCompare(left, right) {
  return left.localeCompare(right, "zh-Hans-CN", {
    numeric: true,
    sensitivity: "base",
  });
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function hasSips() {
  const result = spawnSync("sips", ["--version"], { encoding: "utf8" });
  return result.status === 0;
}

function runSips(args, label) {
  const result = spawnSync("sips", args, { encoding: "utf8" });

  if (result.status !== 0) {
    throw new Error(`${label} 失败：${result.stderr || result.stdout}`);
  }
}

function copyOrConvert(sourcePath, outputPath, { width, sipsAvailable }) {
  const sourceExtension = path.extname(sourcePath).toLowerCase();
  const isSamePath = path.resolve(sourcePath) === path.resolve(outputPath);

  if (isSamePath && !width) {
    return;
  }

  if (sipsAvailable) {
    const args = ["-s", "format", "jpeg"];

    if (width) {
      args.push("-Z", String(width));
    }

    args.push(sourcePath, "--out", outputPath);
    runSips(args, `处理 ${path.basename(sourcePath)}`);
    return;
  }

  if (sourceExtension === ".jpg" || sourceExtension === ".jpeg") {
    if (!isSamePath) {
      fs.copyFileSync(sourcePath, outputPath);
    }
    return;
  }

  throw new Error(
    `无法转换 ${path.basename(sourcePath)}。请在 macOS 上运行，或先把 png/heic 转成 jpg。`,
  );
}

function readPreviousManifest() {
  if (!fs.existsSync(manifestPath)) return null;

  try {
    return JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    return null;
  }
}

function listPhotoFiles() {
  ensureDir(photosDir);

  const entries = fs
    .readdirSync(photosDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((fileName) => !fileName.startsWith("."))
    .filter((fileName) => allowedExtensions.has(path.extname(fileName).toLowerCase()))
    .sort(naturalCompare);

  const previousManifest = readPreviousManifest();

  if (previousManifest?.sourceFiles?.length) {
    const existingSourceFiles = previousManifest.sourceFiles.filter((fileName) =>
      fs.existsSync(path.join(photosDir, fileName)),
    );

    if (existingSourceFiles.length > 0) {
      return existingSourceFiles.sort(naturalCompare);
    }
  }

  const nonGeneratedFiles = entries.filter((fileName) => !/^\d+\.jpe?g$/i.test(fileName));

  if (nonGeneratedFiles.length > 0) {
    return nonGeneratedFiles;
  }

  return entries;
}

function writeManifest(sourceFiles) {
  const manifest = {
    photoCount: sourceFiles.length,
    generatedAt: new Date().toISOString(),
    optimizedWidth,
    sourceFiles,
  };

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

function main() {
  ensureDir(photosDir);
  ensureDir(optimizedDir);

  const sourceFiles = listPhotoFiles();

  if (sourceFiles.length === 0) {
    console.error("没有找到照片。请把 jpg/jpeg/png/heic 放到 public/photos/。");
    process.exit(1);
  }

  const sipsAvailable = hasSips();

  sourceFiles.forEach((fileName, index) => {
    const photoIndex = index + 1;
    const sourcePath = path.join(photosDir, fileName);
    const originalOutputPath = path.join(photosDir, `${photoIndex}.jpg`);
    const optimizedOutputPath = path.join(optimizedDir, `${photoIndex}.jpg`);

    copyOrConvert(sourcePath, originalOutputPath, { sipsAvailable });
    copyOrConvert(sourcePath, optimizedOutputPath, {
      width: optimizedWidth,
      sipsAvailable,
    });
  });

  writeManifest(sourceFiles);

  console.log(`已处理 ${sourceFiles.length} 张照片。`);
  console.log("原图索引：public/photos/1.jpg ...");
  console.log("压缩图：public/photos/optimized/1.jpg ...");
}

main();
