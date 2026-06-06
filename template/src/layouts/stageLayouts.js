export const STAGE_COUNT = 4;

const TAU = Math.PI * 2;

function seeded(index, salt = 1) {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function range(index, salt, amount) {
  return (seeded(index, salt) - 0.5) * amount;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cardSize(isMobile, width, height) {
  return {
    width: isMobile ? width * 0.68 : width,
    height: isMobile ? height * 0.68 : height,
  };
}

function baseCard(overrides = {}) {
  return {
    x: 0,
    y: 0,
    z: 0,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scale: 1,
    opacity: 1,
    blur: 0,
    brightness: 1,
    zIndex: 0,
    width: 150,
    height: 205,
    interactive: true,
    active: false,
    influenced: false,
    dimmed: false,
    ...overrides,
  };
}

function hiddenCard() {
  return baseCard({
    z: -1200,
    scale: 0.28,
    opacity: 0,
    brightness: 0.7,
    interactive: false,
  });
}

export function depthLayer(layout) {
  return Math.round(5000 + layout.z + layout.zIndex * 100);
}

export function getCoverLayout(index, count, viewport, selectedIndex = 0, interaction = {}) {
  const { isMobile, width, height } = viewport;
  const dragX = interaction.dragX ?? 0;
  const dragY = interaction.dragY ?? 0;
  const hoveredIndex = interaction.hoveredIndex;

  if (index > 16) return hiddenCard();

  if (index < 5) {
    const slots = isMobile
      ? [
          [-78, -96, 160, -5, 12, -8, 0.95],
          [70, -42, 210, 2, -10, 7, 1.06],
          [-40, 104, 140, 6, 8, 5, 0.9],
          [116, 112, 70, -3, -16, 11, 0.78],
          [-126, 40, 40, 4, 18, -12, 0.72],
        ]
      : [
          [-260, -70, 160, -4, 16, -8, 1.06],
          [-52, 42, 240, 2, -8, 5, 1.2],
          [180, -72, 140, -3, -18, 8, 1],
          [334, 90, 50, 4, -26, 13, 0.78],
          [-392, 126, 20, 6, 24, -12, 0.74],
        ];
    const slot = slots[index];
    const size = cardSize(isMobile, 170, 232);
    const depthFactor = 1 + slot[2] / 260;
    const isHovered = hoveredIndex === index;
    const nearHover = Number.isFinite(hoveredIndex) && Math.abs(hoveredIndex - index) <= 2;

    return baseCard({
      x: slot[0] + dragX * 0.16 * depthFactor,
      y: slot[1] + dragY * 0.12 * depthFactor + (isHovered ? -10 : 0),
      z: slot[2] + (isHovered ? 42 : nearHover ? 12 : 0),
      rotateX: slot[3] - dragY * 0.015,
      rotateY: slot[4] + dragX * 0.018,
      rotateZ: slot[5],
      scale: slot[6] * (isHovered ? 1.08 : nearHover ? 1.025 : 1),
      opacity: 1,
      brightness: isHovered ? 1.18 : nearHover ? 1.08 : 1.06,
      width: size.width,
      height: size.height,
      zIndex: slot[2] / 70 + (isHovered ? 4 : 0),
      active: isHovered,
      influenced: nearHover && !isHovered,
    });
  }

  const bgIndex = index - 5;
  const angle = (bgIndex / 12) * TAU + seeded(index, 4) * 0.38;
  const radius = Math.min(width, height) * (isMobile ? 0.42 : 0.4);
  const size = cardSize(isMobile, 78, 108);

  return baseCard({
    x: Math.cos(angle) * radius + range(index, 5, isMobile ? 46 : 86) + dragX * 0.05,
    y: Math.sin(angle) * radius * 0.68 + range(index, 6, isMobile ? 52 : 86) + dragY * 0.04,
    z: -360 - seeded(index, 7) * 260,
    rotateX: range(index, 8, 18),
    rotateY: range(index, 9, 26),
    rotateZ: range(index, 10, 18),
    scale: 0.46 + seeded(index, 11) * 0.16,
    opacity: 0.16 + seeded(index, 12) * 0.16,
    brightness: 0.82,
    width: size.width,
    height: size.height,
    zIndex: -4,
  });
}

export function getCorridorLayout(index, count, viewport, selectedIndex = 0, interaction = {}) {
  const { isMobile, width, height } = viewport;
  const progress = clamp(interaction.corridorProgress ?? 0, 0, Math.max(count - 1, 0));
  const spacingBoost = clamp(interaction.corridorSpacingBoost ?? 0, 0, 1);
  const pulledIndex = interaction.pulledIndex;
  const hoveredIndex = interaction.hoveredIndex;
  const activeIndex = Number.isFinite(pulledIndex)
    ? pulledIndex
    : clamp(Math.round(progress), 0, Math.max(count - 1, 0));
  const offset = index - progress;
  const distance = Math.abs(offset);
  const isPulled = pulledIndex === index;
  const hasPulled = Number.isFinite(pulledIndex);
  const activeDistance = Math.abs(index - activeIndex);
  const isActive = activeDistance === 0 && !hasPulled;
  const isHovered = hoveredIndex === index;
  const isNeighbor = activeDistance > 0 && activeDistance <= 2;
  const size = cardSize(isMobile, 148, 202);

  if (isPulled) {
    const previewScale = isMobile ? 1.06 : 1.08;
    const maxVisualWidth = isMobile ? Math.min(320, width - 48) : 340;
    const maxVisualHeight = height * (isMobile ? 0.48 : 0.54);
    const maxPreviewWidth = Math.min(
      isMobile ? 280 : 320,
      width * (isMobile ? 0.58 : 0.26),
      maxVisualWidth / previewScale,
      maxVisualHeight / (1.365 * previewScale),
    );
    const minPreviewWidth = Math.min(isMobile ? 170 : 280, maxPreviewWidth);
    const previewWidth = clamp(
      width * (isMobile ? 0.52 : 0.24),
      minPreviewWidth,
      maxPreviewWidth,
    );
    const pulledSize = {
      width: previewWidth,
      height: previewWidth * 1.365,
    };
    const visualHeight = pulledSize.height * previewScale;
    const maxSafeLift = Math.max(70, height / 2 - visualHeight / 2 - (isMobile ? 28 : 36));
    const lift = clamp(isMobile ? 92 : 108, 80, Math.min(isMobile ? 118 : 130, maxSafeLift));
    return baseCard({
      x: 0,
      y: -lift,
      z: isMobile ? 105 : 118,
      rotateX: -2.5,
      rotateY: isMobile ? -3 : 3,
      rotateZ: isMobile ? -2.5 : -2,
      scale: previewScale,
      opacity: 1,
      brightness: 1.22,
      width: pulledSize.width,
      height: pulledSize.height,
      zIndex: 24,
      active: true,
    });
  }

  if (distance > (isMobile ? 5.4 : 6.6)) {
    return hiddenCard();
  }

  const direction = Math.sign(offset);
  const lane = index % 2 === 0 ? -1 : 1;
  const baseSpacing = isMobile ? 78 : 116;
  const maxExtraSpacing = isMobile ? 24 : 42;
  const dynamicSpacing = baseSpacing + maxExtraSpacing * spacingBoost;
  const xUnit = dynamicSpacing;
  const x = offset * xUnit;
  const laneY = lane * (isMobile ? 36 : 36);
  const y = laneY + Math.sin(offset * 0.66) * (isMobile ? 12 : 12);
  const z = 220 - distance * (isMobile ? 82 : 86) - Math.abs(lane) * 8;
  const activeBoost = isActive ? 0.06 : isHovered ? 0.045 : 0;
  const scale = clamp(1.14 - distance * 0.115 + activeBoost, isMobile ? 0.54 : 0.5, 1.22);
  const dim = hasPulled ? 0.34 : 1;
  const avoid = isNeighbor ? Math.sign(index - activeIndex) * (isMobile ? 16 : 24) : 0;

  return baseCard({
    x: x + direction * Math.min(distance * distance * (isMobile ? 5 : 5), isMobile ? 58 : 64) + avoid,
    y: y + (isHovered ? -8 : 0),
    z: z + (isActive ? 44 : isHovered ? 32 : isNeighbor ? -18 : 0) - (hasPulled ? 70 : 0),
    rotateX: Math.sin(offset * 0.4) * -4 + lane * 1.4,
    rotateY: clamp(offset * -16, -58, 58),
    rotateZ: clamp(offset * 2.1 + lane * 2.6, -11, 11),
    scale,
    opacity: clamp((1 - distance * 0.09) * dim, hasPulled ? 0.16 : 0.38, 1),
    brightness: clamp((1.08 - distance * 0.045 + (isActive ? 0.1 : isHovered ? 0.08 : 0)) * (hasPulled ? 0.56 : 1), 0.48, 1.2),
    width: size.width,
    height: size.height,
    zIndex: 8 - distance + (isActive ? 4 : isHovered ? 3 : 0),
    active: isActive || isHovered,
    influenced: isNeighbor && !isActive,
    dimmed: hasPulled,
  });
}

export function getWallLayout(index, count, viewport, selectedIndex = 0, interaction = {}) {
  const { isMobile, width, height } = viewport;
  const columns = isMobile ? 4 : 6;
  const col = index % columns;
  const row = Math.floor(index / columns);
  const rows = Math.ceil(count / columns);
  const gapX = isMobile ? 98 : 156;
  const gapY = isMobile ? 126 : 174;
  const stagger = row % 2 ? gapX * 0.18 : -gapX * 0.08;
  const offsetX = interaction.wallOffsetX ?? 0;
  const offsetY = interaction.wallOffsetY ?? 0;
  const focusedIndex = interaction.focusedIndex;
  const hoveredIndex = interaction.hoveredIndex;
  const hasFocus = Number.isFinite(focusedIndex);
  const isFocused = focusedIndex === index;
  const isHovered = hoveredIndex === index;
  const hoverDistance = Number.isFinite(hoveredIndex) ? Math.abs(hoveredIndex - index) : Infinity;
  const isHoverNeighbor = hoverDistance > 0 && hoverDistance <= 3;
  const size = cardSize(isMobile, 124, 170);
  const centerX = (col - (columns - 1) / 2) * gapX + stagger;
  const centerY = (row - (rows - 1) / 2) * gapY;
  const screenDistance = Math.hypot((centerX + offsetX) / width, (centerY + offsetY) / height);

  return baseCard({
    x: isFocused ? 0 : centerX + offsetX + (isHoverNeighbor ? Math.sign(index - hoveredIndex) * (isMobile ? 5 : 9) : 0),
    y: isFocused ? (isMobile ? -24 : -22) : centerY + offsetY + (isHovered ? -12 : 0),
    z: isFocused ? 260 : -70 + Math.sin(index * 0.73) * (isMobile ? 40 : 70) + (isHovered ? 58 : isHoverNeighbor ? -28 : 0) - (hasFocus && !isFocused ? 62 : 0),
    rotateX: (row - (rows - 1) / 2) * -1.4,
    rotateY: (col - (columns - 1) / 2) * 1.7,
    rotateZ: range(index, 31, 5),
    scale: isFocused ? (isMobile ? 1.28 : 1.26) : clamp(1 - screenDistance * 0.08 + (isHovered ? 0.09 : isHoverNeighbor ? -0.025 : 0), 0.8, 1.12),
    opacity: isFocused ? 1 : clamp((1 - screenDistance * 0.12) * (hasFocus ? 0.34 : isHoverNeighbor ? 0.82 : 1), hasFocus ? 0.16 : 0.54, 1),
    brightness: isFocused ? 1.18 : clamp((1 - screenDistance * 0.08 + (isHovered ? 0.16 : isHoverNeighbor ? -0.08 : 0)) * (hasFocus ? 0.58 : 1), 0.5, 1.2),
    width: isFocused ? size.width * 1.12 : size.width,
    height: isFocused ? size.height * 1.12 : size.height,
    zIndex: isFocused ? 16 : 2 - screenDistance + (isHovered ? 8 : isHoverNeighbor ? 0 : 0),
    active: isFocused || isHovered,
    influenced: isHoverNeighbor,
    dimmed: hasFocus && !isFocused,
  });
}

export function getFlipCardsLayout(index, count, viewport, selectedIndex = 0, interaction = {}) {
  const { isMobile } = viewport;
  const dragX = interaction.dragX ?? 0;
  const dragY = interaction.dragY ?? 0;
  const hoveredIndex = interaction.hoveredIndex;
  const visibleCount = Math.min(count, isMobile ? 9 : 12);
  if (index >= visibleCount) return hiddenCard();

  const columns = isMobile ? 3 : 4;
  const row = Math.floor(index / columns);
  const col = index % columns;
  const rows = Math.ceil(visibleCount / columns);
  const gapX = isMobile ? 104 : 148;
  const gapY = isMobile ? 138 : 174;
  const size = cardSize(isMobile, 132, 178);
  const xShift = isMobile ? 0 : 150;
  const yShift = isMobile ? 104 : 42;

  const isHovered = hoveredIndex === index;
  const hoverDistance = Number.isFinite(hoveredIndex) ? Math.abs(hoveredIndex - index) : Infinity;
  const isHoverNeighbor = hoverDistance > 0 && hoverDistance <= 2;

  return baseCard({
    x:
      (col - (columns - 1) / 2) * gapX +
      range(index, 71, isMobile ? 12 : 22) +
      xShift +
      dragX * (0.035 + row * 0.012),
    y:
      (row - (rows - 1) / 2) * gapY +
      range(index, 72, isMobile ? 12 : 20) +
      yShift +
      dragY * (0.03 + col * 0.008) +
      (isHovered ? -8 : 0),
    z: 50 + Math.sin(index) * 34 + (isHovered ? 32 : isHoverNeighbor ? 8 : 0),
    rotateX: range(index, 73, 8),
    rotateY: range(index, 74, 10),
    rotateZ: range(index, 75, 10),
    scale: isHovered ? 1.08 : isHoverNeighbor ? 1.024 : 1,
    opacity: 1,
    brightness: isHovered ? 1.16 : isHoverNeighbor ? 1.06 : 1,
    width: size.width,
    height: size.height,
    zIndex: 4 + (isHovered ? 5 : isHoverNeighbor ? 1 : 0),
    active: isHovered,
    influenced: isHoverNeighbor,
  });
}

export function getStageLayout(stage, index, count, viewport, selectedIndex = 0, interaction = {}) {
  if (stage === 1) return getCorridorLayout(index, count, viewport, selectedIndex, interaction);
  if (stage === 2) return getWallLayout(index, count, viewport, selectedIndex, interaction);
  if (stage === 3) return getFlipCardsLayout(index, count, viewport, selectedIndex, interaction);
  return getCoverLayout(index, count, viewport, selectedIndex, interaction);
}

export function clampSceneInteraction(stage, interaction, count, viewport) {
  if (stage === 1) {
    interaction.corridorProgress = clamp(interaction.corridorProgress ?? 0, 0, Math.max(count - 1, 0));
  }

  if (stage === 2) {
    const limitX = viewport.isMobile ? 260 : 430;
    const limitY = viewport.isMobile ? 360 : 420;
    interaction.wallOffsetX = clamp(interaction.wallOffsetX ?? 0, -limitX, limitX);
    interaction.wallOffsetY = clamp(interaction.wallOffsetY ?? 0, -limitY, limitY);
  }

  if (Number.isFinite(interaction.focusedIndex)) {
    interaction.focusedIndex = clamp(interaction.focusedIndex, 0, Math.max(count - 1, 0));
  }

  if (Number.isFinite(interaction.pulledIndex)) {
    interaction.pulledIndex = clamp(interaction.pulledIndex, 0, Math.max(count - 1, 0));
  }

  if (Number.isFinite(interaction.hoveredIndex)) {
    interaction.hoveredIndex = clamp(interaction.hoveredIndex, 0, Math.max(count - 1, 0));
  }
}
