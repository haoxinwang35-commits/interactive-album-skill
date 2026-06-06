import gsap from "gsap";
import { depthLayer, getStageLayout } from "../layouts/stageLayouts.js";
import { albumConfig } from "../config.js";

function setLayer(element, layout) {
  element.style.zIndex = String(depthLayer(layout));
  element.style.pointerEvents = layout.interactive === false ? "none" : "auto";
}

function setLayoutState(element, layout) {
  setLayer(element, layout);
  element.classList.toggle("is-active-layout", layout.active === true);
  element.classList.toggle("is-influenced-layout", layout.influenced === true);
  element.classList.toggle("is-dimmed-layout", layout.dimmed === true);
}

export function setCardLayout(element, layout) {
  if (!element) return;

  setLayoutState(element, layout);
  gsap.set(element, {
    x: layout.x,
    y: layout.y,
    z: layout.z,
    rotationX: layout.rotateX,
    rotationY: layout.rotateY,
    rotation: layout.rotateZ,
    scale: layout.scale,
    opacity: layout.opacity,
    "--card-w": `${layout.width}px`,
    "--card-h": `${layout.height}px`,
    "--blur": `${layout.blur}px`,
    "--brightness": layout.brightness,
    force3D: true,
  });
}

export function animateCardsToLayouts(timeline, elements, layouts, options = {}) {
  const duration = options.duration ?? albumConfig.animation.stageDuration;
  const ease = options.ease ?? "expo.inOut";

  elements.forEach((element, index) => {
    const layout = layouts[index];
    if (element && layout) {
      setLayoutState(element, layout);
    }
  });

  timeline.to(
    elements,
    {
      x: (index) => layouts[index]?.x ?? 0,
      y: (index) => layouts[index]?.y ?? 0,
      z: (index) => layouts[index]?.z ?? 0,
      rotationX: (index) => layouts[index]?.rotateX ?? 0,
      rotationY: (index) => layouts[index]?.rotateY ?? 0,
      rotation: (index) => layouts[index]?.rotateZ ?? 0,
      scale: (index) => layouts[index]?.scale ?? 1,
      opacity: (index) => layouts[index]?.opacity ?? 1,
      "--card-w": (index) => `${layouts[index]?.width ?? 150}px`,
      "--card-h": (index) => `${layouts[index]?.height ?? 205}px`,
      "--blur": (index) => `${layouts[index]?.blur ?? 0}px`,
      "--brightness": (index) => layouts[index]?.brightness ?? 1,
      duration,
      ease,
      stagger: {
        amount: options.staggerAmount ?? albumConfig.animation.staggerAmount,
        from: options.staggerFrom ?? "center",
      },
      force3D: true,
    },
    options.position ?? 0,
  );
}

export function buildStageTimeline({
  elements,
  stage,
  viewport,
  selectedIndex,
  interaction,
  onComplete,
  onInterrupt,
}) {
  const timeline = gsap.timeline({
    defaults: { overwrite: "auto" },
    onComplete,
    onInterrupt,
  });
  const count = elements.length;

  timeline.to(
    elements,
    {
      z: "-=90",
      scale: "*=0.96",
      opacity: (index, target) => Math.max(Number(gsap.getProperty(target, "opacity")) * 0.86, 0.16),
      duration: 0.26,
      ease: "power2.out",
      stagger: { amount: 0.12, from: "center" },
    },
    0,
  );

  const layouts = elements.map((_, index) =>
    getStageLayout(stage, index, count, viewport, selectedIndex, interaction),
  );

  animateCardsToLayouts(timeline, elements, layouts, {
    duration: stage === 0 ? 1.1 : albumConfig.animation.stageDuration,
    ease: "expo.inOut",
    staggerAmount: albumConfig.animation.staggerAmount,
    position: 0.16,
  });

  return timeline;
}
