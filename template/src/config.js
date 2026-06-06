import { generatedAlbumData } from "./generatedAlbumData.js";

export const albumConfig = {
  pageTitle: "Memory Galaxy",
  photoCount: generatedAlbumData.photoCount,
  defaultHeroIndex: 0,

  photos: {
    // 页面优先读取压缩展示图；原图仍保留在 public/photos/。
    basePath: "/photos/optimized",
    fallbackBasePath: "/photos",
    startIndex: 1,
    extension: "jpg",
  },

  animation: {
    stageDuration: 1.22,
    modalDuration: 0.45,
    staggerAmount: 0.34,
    dragLimit: 6,
    maxTilt: 8,
    ambientFloat: 4.2,
    ambientRotate: 0.75,
    hoverInfluence: 3,
    corridorInertia: 0.92,
    corridorVelocityScale: 0.026,
    corridorSnapDuration: 0.52,
    corridorSnapEase: "power3.out",
    pullCardDuration: 0.82,
  },

  particles: {
    enabled: true,
    desktopCount: 150,
    desktopStarCount: 148,
    desktopFloatCount: 56,
    mobileCount: 44,
    mouseGlow: true,
    maxBurstCount: 132,
    clickBurstDesktop: 30,
    clickBurstMobile: 16,
  },

  music: {
    enabled: true,
    src: "/music/bg.mp3",
    missingText: "请把音乐文件放到 public/music/bg.mp3",
  },

  stageTexts: [
    {
      title: "Memory Galaxy",
      subtitle: "把喜欢的瞬间收藏成星河",
      hint: "拖动照片空间 / 点击照片查看回忆",
      align: "right-low",
    },
    {
      title: "Draw Corridor",
      subtitle: "左右拖动长廊，抽出一张记忆卡片",
      hint: "拖动浏览 / 点击照片抽卡",
      align: "bottom",
    },
    {
      title: "Interactive Wall",
      subtitle: "拖动整面照片墙，寻找想看的瞬间",
      hint: "上下左右拖动 / 点击照片聚焦",
      align: "right-low",
    },
    {
      title: "Flip Memory Cards",
      subtitle: "翻开卡片背面，读一段小小回忆",
      hint: "单击翻卡 / 双击或按钮查看详情",
      align: "top",
    },
  ],

  defaultPhotoDetail: {
    title: "这一刻，值得被收藏",
    date: "Memory Galaxy",
    description:
      "这里可以写下这张照片背后的故事。你可以在 src/config.js 里替换成自己的文案。",
  },
};

export const photoDetails = [
  ...generatedAlbumData.photoDetails,
];

export function getPhotoDetail(photoId) {
  const detail = photoDetails.find((item) => item.id === Number(photoId));

  return {
    id: Number(photoId),
    ...albumConfig.defaultPhotoDetail,
    ...detail,
  };
}

export function createPhotoCandidates() {
  const { basePath, fallbackBasePath, startIndex, extension } = albumConfig.photos;

  return Array.from({ length: albumConfig.photoCount }, (_, itemIndex) => {
    const photoIndex = startIndex + itemIndex;

    return {
      id: photoIndex,
      src: `${basePath}/${photoIndex}.${extension}`,
      fallbackSrc: `${fallbackBasePath}/${photoIndex}.${extension}`,
      alt: `相册照片 ${photoIndex}`,
    };
  });
}
