import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { albumConfig, getPhotoDetail } from "../config.js";
import {
  clampSceneInteraction,
  getStageLayout,
  STAGE_COUNT,
} from "../layouts/stageLayouts.js";
import { animateCardsToLayouts, buildStageTimeline, setCardLayout } from "../utils/animation.js";
import PhotoCard from "./PhotoCard.jsx";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    isMobile: window.innerWidth <= 720,
  }));

  useEffect(() => {
    const update = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        isMobile: window.innerWidth <= 720,
      });
    };

    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return viewport;
}

export default function AlbumStage({
  photos,
  stage,
  setStage,
  isAnimating,
  setIsAnimating,
  selectedPhoto,
  isModalOpen,
  onPhotoDetailRequest,
}) {
  const viewport = useViewport();
  const boardRef = useRef(null);
  const cardRefs = useRef([]);
  const pointerRef = useRef(null);
  const draggedRef = useRef(false);
  const timelineRef = useRef(null);
  const rafRef = useRef(0);
  const ambientRafRef = useRef(0);
  const corridorRafRef = useRef(0);
  const corridorVelocityRef = useRef(0);
  const corridorSnapTweenRef = useRef(null);
  const isPageVisibleRef = useRef(!document.hidden);
  const isModalOpenRef = useRef(isModalOpen);
  const previousModalOpenRef = useRef(isModalOpen);
  const wallReturnRef = useRef(null);
  const detailTimerRef = useRef(0);
  const flipTimerRef = useRef(0);
  const interactionModeRef = useRef("idle");
  const rotateXTo = useRef(null);
  const rotateYTo = useRef(null);
  const interactionRef = useRef({
    dragX: 0,
    dragY: 0,
    corridorProgress: 0,
    corridorSpacingBoost: 0,
    wallOffsetX: 0,
    wallOffsetY: 0,
    focusedPhotoId: null,
    focusedIndex: null,
    pulledIndex: null,
    hoveredPhotoId: null,
    hoveredIndex: null,
    flippedPhotoIds: new Set(),
  });
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [flipVersion, setFlipVersion] = useState(0);
  const [pulledPhoto, setPulledPhoto] = useState(null);
  const [focusedPhoto, setFocusedPhoto] = useState(null);
  const [interactionMode, setInteractionModeState] = useState("idle");

  const visiblePhotos = useMemo(
    () => photos.filter((photo) => !hiddenIds.has(photo.id)),
    [hiddenIds, photos],
  );

  const validFlipPhotos = useMemo(
    () =>
      photos
        .filter((photo) => photo?.id && photo?.src && !hiddenIds.has(photo.id))
        .slice(0, viewport.isMobile ? 9 : 12),
    [hiddenIds, photos, viewport.isMobile],
  );

  const renderedPhotos = useMemo(() => {
    if (stage !== 3) return visiblePhotos;
    return validFlipPhotos;
  }, [stage, validFlipPhotos, visiblePhotos]);

  const selectedIndex = useMemo(() => {
    const index = visiblePhotos.findIndex((photo) => photo.id === selectedPhoto?.id);
    return Math.max(index, 0);
  }, [selectedPhoto, visiblePhotos]);

  const focusedDetail = useMemo(
    () => (focusedPhoto ? getPhotoDetail(focusedPhoto.id) : null),
    [focusedPhoto],
  );

  function setInteractionMode(mode, reason = "") {
    if (interactionModeRef.current === mode) return;

    interactionModeRef.current = mode;
    setInteractionModeState(mode);
    if (reason) {
      console.info("[MemoryGalaxy] interaction", { mode, reason });
    }
  }

  function clearScheduledDetail() {
    if (!detailTimerRef.current) return;
    window.clearTimeout(detailTimerRef.current);
    detailTimerRef.current = 0;
  }

  function clearFlipTimer() {
    if (!flipTimerRef.current) return;
    window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = 0;
  }

  function resetInteractionState(reason, options = {}) {
    const {
      keepTimeline = false,
      preserveCorridorProgress = true,
      preserveWallOffset = true,
      preserveFlips = stage === 3,
      emitClear = true,
      updateLayout = true,
    } = options;

    const interaction = interactionRef.current;
    const corridorProgress = preserveCorridorProgress ? interaction.corridorProgress : 0;
    const wallOffsetX =
      typeof preserveWallOffset === "object"
        ? preserveWallOffset.x
        : preserveWallOffset
          ? interaction.wallOffsetX
          : 0;
    const wallOffsetY =
      typeof preserveWallOffset === "object"
        ? preserveWallOffset.y
        : preserveWallOffset
          ? interaction.wallOffsetY
          : 0;

    clearScheduledDetail();
    clearFlipTimer();
    if (!keepTimeline) {
      timelineRef.current?.kill();
      timelineRef.current = null;
    }
    killCorridorMotion();
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    corridorVelocityRef.current = 0;
    pointerRef.current = null;
    draggedRef.current = false;

    interaction.dragX = 0;
    interaction.dragY = 0;
    interaction.corridorProgress = corridorProgress;
    interaction.corridorSpacingBoost = 0;
    interaction.wallOffsetX = wallOffsetX ?? 0;
    interaction.wallOffsetY = wallOffsetY ?? 0;
    interaction.focusedPhotoId = null;
    interaction.focusedIndex = null;
    interaction.pulledIndex = null;
    interaction.hoveredPhotoId = null;
    interaction.hoveredIndex = null;

    if (!preserveFlips && interaction.flippedPhotoIds.size > 0) {
      interaction.flippedPhotoIds = new Set();
      setFlipVersion((version) => version + 1);
    }

    setPulledPhoto(null);
    setFocusedPhoto(null);
    setIsAnimating(false);
    setInteractionMode("idle", reason);

    if (emitClear) {
      window.dispatchEvent(
        new CustomEvent("memory-clear-temporary", {
          detail: { reason },
        }),
      );
    }

    if (updateLayout) {
      scheduleLayoutUpdate();
    }
  }

  useEffect(() => {
    if (!boardRef.current) return;

    rotateXTo.current = gsap.quickTo(boardRef.current, "rotationX", {
      duration: 0.26,
      ease: "power3.out",
    });
    rotateYTo.current = gsap.quickTo(boardRef.current, "rotationY", {
      duration: 0.26,
      ease: "power3.out",
    });
  }, []);

  useEffect(() => {
    isModalOpenRef.current = isModalOpen;
  }, [isModalOpen]);

  useEffect(() => {
    console.info("[MemoryGalaxy] state", {
      stage,
      interactionMode,
      isModalOpen,
      pulledPhotoId: pulledPhoto?.id ?? null,
      focusedPhotoId: interactionRef.current.focusedPhotoId ?? null,
    });
  }, [stage, interactionMode, isModalOpen, pulledPhoto?.id]);

  useEffect(() => {
    const validIds = new Set((stage === 3 ? validFlipPhotos : visiblePhotos).map((photo) => photo.id));
    const flipped = interactionRef.current.flippedPhotoIds;
    let changed = false;

    for (const photoId of flipped) {
      if (!validIds.has(photoId)) {
        flipped.delete(photoId);
        changed = true;
      }
    }

    if (changed) {
      setFlipVersion((version) => version + 1);
    }
  }, [stage, validFlipPhotos, visiblePhotos]);

  useEffect(() => {
    let startTime = performance.now();

    function handleVisibilityChange() {
      isPageVisibleRef.current = !document.hidden;
      if (isPageVisibleRef.current) {
        startTime = performance.now();
        cancelAnimationFrame(ambientRafRef.current);
        ambientRafRef.current = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(ambientRafRef.current);
      }
    }

    function tick(now) {
      if (!isPageVisibleRef.current) return;

      const elapsed = (now - startTime) / 1000;
      const elements = getElements();
      const mode = interactionModeRef.current;
      const shouldPause = isModalOpenRef.current || mode === "dragging";
      if (shouldPause) {
        ambientRafRef.current = requestAnimationFrame(tick);
        return;
      }
      const floatAmount = viewport.isMobile
        ? albumConfig.animation.ambientFloat * 0.58
        : albumConfig.animation.ambientFloat;
      const rotateAmount = viewport.isMobile
        ? albumConfig.animation.ambientRotate * 0.55
        : albumConfig.animation.ambientRotate;

      elements.forEach((element, index) => {
        const phase = index * 0.73;
        const speed = 0.42 + (index % 5) * 0.035;
        const floatY = Math.sin(elapsed * speed + phase) * floatAmount;
        const rotate = Math.cos(elapsed * speed * 0.82 + phase) * rotateAmount;
        const scale = 1 + (Math.sin(elapsed * (speed * 0.68) + phase * 1.17) + 1) * 0.0075;
        element.style.setProperty("--float-y", `${floatY.toFixed(2)}px`);
        element.style.setProperty("--float-r", `${rotate.toFixed(3)}deg`);
        element.style.setProperty("--float-scale", scale.toFixed(4));
      });

      ambientRafRef.current = requestAnimationFrame(tick);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    ambientRafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(ambientRafRef.current);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [stage, viewport.isMobile, renderedPhotos.length]);

  function getElements() {
    return cardRefs.current.slice(0, renderedPhotos.length).filter(Boolean);
  }

  function emitCardLinks(elements = getElements()) {
    if (stage !== 0 && stage !== 2) return;

    const points = elements
      .slice(0, stage === 0 ? 17 : 24)
      .filter((element) => {
        const style = window.getComputedStyle(element);
        return style.pointerEvents !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0.12;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      });

    window.dispatchEvent(
      new CustomEvent("memory-card-links", {
        detail: { points },
      }),
    );
  }

  function findPhotoAtPoint(x, y) {
    const elements = getElements();
    let bestMatch = null;
    let bestLayer = -Infinity;

    elements.forEach((element, index) => {
      const style = window.getComputedStyle(element);
      if (style.pointerEvents === "none" || style.visibility === "hidden") return;
      if (Number(style.opacity) < 0.22) return;

      const rect = element.getBoundingClientRect();
      const padding = viewport.isMobile ? 10 : 16;
      const isInside =
        x >= rect.left - padding &&
        x <= rect.right + padding &&
        y >= rect.top - padding &&
        y <= rect.bottom + padding;

      if (!isInside) return;

      const layer = Number(style.zIndex) || 0;
      if (layer > bestLayer) {
        const image = element.querySelector("img");
        bestLayer = layer;
        bestMatch = {
          ...renderedPhotos[index],
          src: image?.currentSrc || image?.src || renderedPhotos[index].src,
        };
      }
    });

    return bestMatch;
  }

  function applyInteractiveLayouts() {
    rafRef.current = 0;

    const elements = getElements();
    const interaction = interactionRef.current;
    clampSceneInteraction(stage, interaction, elements.length, viewport);

    elements.forEach((element, index) => {
      setCardLayout(
        element,
        getStageLayout(stage, index, elements.length, viewport, selectedIndex, interaction),
      );
    });
    emitCardLinks(elements);
  }

  function scheduleLayoutUpdate() {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(applyInteractiveLayouts);
  }

  function animateToCurrentLayouts(options = {}) {
    const elements = getElements();
    if (elements.length === 0) return;

    const interaction = interactionRef.current;
    clampSceneInteraction(stage, interaction, elements.length, viewport);
    const layouts = elements.map((_, index) =>
      getStageLayout(stage, index, elements.length, viewport, selectedIndex, interaction),
    );

    timelineRef.current?.kill();
    if (options.mode) {
      setInteractionMode(options.mode, options.reason ?? "layout-animation");
    }

    timelineRef.current = gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        emitCardLinks(elements);
        options.onComplete?.();
      },
      onInterrupt: () => {
        options.onInterrupt?.();
      },
    });
    animateCardsToLayouts(timelineRef.current, elements, layouts, {
      duration: options.duration ?? 0.56,
      ease: options.ease ?? "power3.out",
      staggerAmount: options.staggerAmount ?? 0.12,
      position: 0,
    });
  }

  function setCorridorProgress(value) {
    const max = Math.max(visiblePhotos.length - 1, 0);
    interactionRef.current.corridorProgress = clamp(value, 0, max);
    scheduleLayoutUpdate();
  }

  function killCorridorMotion() {
    cancelAnimationFrame(corridorRafRef.current);
    corridorRafRef.current = 0;
    corridorSnapTweenRef.current?.kill();
    corridorSnapTweenRef.current = null;
  }

  function snapCorridorToNearest() {
    if (visiblePhotos.length === 0 || interactionRef.current.pulledIndex !== null) return;

    const target = clamp(
      Math.round(interactionRef.current.corridorProgress),
      0,
      visiblePhotos.length - 1,
    );

    corridorSnapTweenRef.current?.kill();
    corridorSnapTweenRef.current = gsap.to(interactionRef.current, {
      corridorProgress: target,
      duration: albumConfig.animation.corridorSnapDuration,
      ease: albumConfig.animation.corridorSnapEase,
      overwrite: true,
      onUpdate: scheduleLayoutUpdate,
      onComplete: () => {
        corridorVelocityRef.current = 0;
        interactionRef.current.corridorSpacingBoost = 0;
        setInteractionMode("idle", "corridor-snap-complete");
        scheduleLayoutUpdate();
      },
      onInterrupt: () => {
        corridorVelocityRef.current = 0;
        interactionRef.current.corridorSpacingBoost = 0;
        setInteractionMode("idle", "corridor-snap-interrupt");
      },
    });
  }

  function startCorridorInertia() {
    if (stage !== 1 || visiblePhotos.length === 0 || interactionRef.current.pulledIndex !== null) {
      return;
    }

    cancelAnimationFrame(corridorRafRef.current);

    const tick = () => {
      if (!isPageVisibleRef.current) {
        corridorRafRef.current = requestAnimationFrame(tick);
        return;
      }

      const velocity = corridorVelocityRef.current;
      interactionRef.current.corridorSpacingBoost = clamp(Math.abs(velocity) / 0.48, 0, 1);
      if (Math.abs(velocity) < 0.004) {
        corridorRafRef.current = 0;
        interactionRef.current.corridorSpacingBoost = 0;
        snapCorridorToNearest();
        return;
      }

      setCorridorProgress(interactionRef.current.corridorProgress + velocity);
      corridorVelocityRef.current *= albumConfig.animation.corridorInertia;
      corridorRafRef.current = requestAnimationFrame(tick);
    };

    corridorRafRef.current = requestAnimationFrame(tick);
  }

  function emitPhotoSpark(point, count = 24) {
    if (!point) return;
    window.dispatchEvent(
      new CustomEvent("memory-photo-spark", {
        detail: {
          x: point.x,
          y: point.y,
          count,
        },
      }),
    );
  }

  function emitStageWave(point) {
    window.dispatchEvent(
      new CustomEvent("memory-stage-wave", {
        detail: point ?? {},
      }),
    );
  }

  function emitCardTrail(point) {
    if (!point) return;
    window.dispatchEvent(
      new CustomEvent("memory-card-trail", {
        detail: {
          x: point.x,
          y: point.y,
          toX: viewport.width / 2,
          toY: viewport.height / 2 - (viewport.isMobile ? 126 : 184),
        },
      }),
    );
  }

  useEffect(() => {
    const elements = getElements();
    if (elements.length === 0) return undefined;

    resetInteractionState("stage-change", {
      preserveCorridorProgress: true,
      preserveWallOffset: false,
      preserveFlips: stage === 3,
      emitClear: true,
      updateLayout: false,
    });
    setIsAnimating(true);
    setInteractionMode("transitioning", "stage-transition");

    gsap.to(boardRef.current, {
      x: 0,
      y: 0,
      rotationX: 0,
      rotationY: 0,
      duration: 0.32,
      ease: "power3.out",
    });

    const interaction = interactionRef.current;

    if (stage === 1) {
      interaction.corridorProgress = Math.min(
        Math.max(interaction.corridorProgress || 2, 0),
        Math.max(elements.length - 1, 0),
      );
    }

    clampSceneInteraction(stage, interaction, elements.length, viewport);

    let completed = false;
    timelineRef.current = buildStageTimeline({
      elements,
      stage,
      viewport,
      selectedIndex,
      interaction,
      onComplete: () => {
        completed = true;
        setIsAnimating(false);
        setInteractionMode("idle", "stage-complete");
        emitCardLinks(elements);
      },
      onInterrupt: () => {
        if (completed) return;
        setIsAnimating(false);
        setInteractionMode("idle", "stage-interrupt");
        emitCardLinks(elements);
      },
    });

    return () => {
      timelineRef.current?.kill();
      cancelAnimationFrame(rafRef.current);
      killCorridorMotion();
    };
  }, [setIsAnimating, stage, viewport, visiblePhotos.length]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (
        isModalOpen ||
        isAnimating ||
        interactionModeRef.current !== "idle" ||
        stage !== 1 ||
        visiblePhotos.length === 0
      ) {
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setInteractionMode("transitioning", "corridor-key-snap");

      const step = event.key === "ArrowRight" ? 1 : -1;
      killCorridorMotion();
      const target = clamp(
        Math.round(interactionRef.current.corridorProgress) + step,
        0,
        visiblePhotos.length - 1,
      );
      corridorSnapTweenRef.current = gsap.to(interactionRef.current, {
        corridorProgress: target,
        duration: albumConfig.animation.corridorSnapDuration,
        ease: albumConfig.animation.corridorSnapEase,
        overwrite: true,
        onUpdate: scheduleLayoutUpdate,
        onComplete: () => setInteractionMode("idle", "corridor-key-snap-complete"),
        onInterrupt: () => setInteractionMode("idle", "corridor-key-snap-interrupt"),
      });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnimating, isModalOpen, stage, visiblePhotos.length]);

  useEffect(() => {
    const wasOpen = previousModalOpenRef.current;
    previousModalOpenRef.current = isModalOpen;

    if (!wasOpen && isModalOpen) {
      setInteractionMode("modal", "modal-open");
      return;
    }

    if (!wasOpen || isModalOpen) return;

    const returnOffset = stage === 2 && wallReturnRef.current
      ? { ...wallReturnRef.current }
      : true;
    wallReturnRef.current = null;

    resetInteractionState("modal-close", {
      preserveCorridorProgress: true,
      preserveWallOffset: returnOffset,
      preserveFlips: stage === 3,
      updateLayout: false,
    });

    if (stage === 1 || stage === 2) {
      animateToCurrentLayouts({
        duration: 0.5,
        ease: "power3.out",
        staggerAmount: 0.08,
        mode: "transitioning",
        reason: "modal-close-layout",
        onComplete: () => setInteractionMode("idle", "modal-close-complete"),
        onInterrupt: () => resetInteractionState("modal-close-interrupt"),
      });
    } else {
      scheduleLayoutUpdate();
    }
  }, [isModalOpen, stage]);

  function advanceStage(point) {
    if (
      isAnimating ||
      isModalOpen ||
      photos.length === 0 ||
      interactionModeRef.current !== "idle"
    ) {
      return;
    }

    setInteractionMode("transitioning", "advance-stage");
    emitStageWave(point);
    setStage((stage + 1) % STAGE_COUNT);
  }

  function openPhotoDetail(photo) {
    if (isAnimating || isModalOpen) return;

    interactionRef.current.focusedPhotoId = photo.id;
    setInteractionMode("modal", "open-detail");
    onPhotoDetailRequest(photo);
  }

  function applyWallFocus(index, photoId) {
    if (!wallReturnRef.current) {
      wallReturnRef.current = {
        x: interactionRef.current.wallOffsetX ?? 0,
        y: interactionRef.current.wallOffsetY ?? 0,
      };
    }

    const columns = viewport.isMobile ? 4 : 6;
    const row = Math.floor(index / columns);
    const col = index % columns;
    const rows = Math.ceil(visiblePhotos.length / columns);
    const gapX = viewport.isMobile ? 98 : 156;
    const gapY = viewport.isMobile ? 126 : 174;
    const stagger = row % 2 ? gapX * 0.18 : -gapX * 0.08;

    interactionRef.current.focusedPhotoId = photoId;
    interactionRef.current.focusedIndex = index;
    interactionRef.current.hoveredPhotoId = null;
    interactionRef.current.hoveredIndex = null;
    interactionRef.current.wallOffsetX = clamp(
      -((col - (columns - 1) / 2) * gapX + stagger),
      viewport.isMobile ? -260 : -430,
      viewport.isMobile ? 260 : 430,
    );
    interactionRef.current.wallOffsetY = clamp(
      -((row - (rows - 1) / 2) * gapY),
      viewport.isMobile ? -360 : -420,
      viewport.isMobile ? 360 : 420,
    );
  }

  function closeWallFocus(reason = "wall-focus-close") {
    if (stage !== 2 || !Number.isFinite(interactionRef.current.focusedIndex)) return false;

    const returnOffset = wallReturnRef.current ? { ...wallReturnRef.current } : null;
    wallReturnRef.current = null;
    setFocusedPhoto(null);
    interactionRef.current.focusedPhotoId = null;
    interactionRef.current.focusedIndex = null;
    interactionRef.current.hoveredPhotoId = null;
    interactionRef.current.hoveredIndex = null;

    if (returnOffset) {
      interactionRef.current.wallOffsetX = returnOffset.x;
      interactionRef.current.wallOffsetY = returnOffset.y;
    }

    window.dispatchEvent(new CustomEvent("memory-clear-temporary", { detail: { reason } }));
    animateToCurrentLayouts({
      duration: 0.46,
      ease: "power3.out",
      staggerAmount: 0.08,
      mode: "transitioning",
      reason,
      onComplete: () => setInteractionMode("idle", "wall-focus-closed"),
      onInterrupt: () => resetInteractionState("wall-focus-close-interrupt"),
    });
    return true;
  }

  function focusWallPhoto(photo, point) {
    const index = visiblePhotos.findIndex((item) => item.id === photo.id);
    if (index < 0) return;

    setFocusedPhoto(photo);
    applyWallFocus(index, photo.id);
    emitPhotoSpark(point, 28);
    animateToCurrentLayouts({
      duration: 0.52,
      ease: "power3.out",
      staggerAmount: 0.08,
      mode: "focusing",
      reason: "wall-focus",
      onComplete: () => setInteractionMode("focused", "wall-focus-complete"),
      onInterrupt: () =>
        resetInteractionState("wall-focus-interrupt", {
          preserveWallOffset: wallReturnRef.current ? { ...wallReturnRef.current } : true,
        }),
    });
  }

  function focusPhotoBeforeDetail(photo) {
    if (isAnimating || isModalOpen) return;
    const mode = interactionModeRef.current;
    if (mode !== "idle" && mode !== "focused" && mode !== "pulled") return;
    if (stage === 1 && mode !== "pulled") return;

    clearScheduledDetail();

    const index = visiblePhotos.findIndex((item) => item.id === photo.id);
    if (index < 0) {
      openPhotoDetail(photo);
      return;
    }

    interactionRef.current.focusedPhotoId = photo.id;
    interactionRef.current.focusedIndex = index;

    if (stage === 2) {
      applyWallFocus(index, photo.id);
      animateToCurrentLayouts({
        duration: 0.42,
        ease: "power3.out",
        staggerAmount: 0.08,
        mode: "focusing",
        reason: "wall-detail-focus",
        onComplete: () => openPhotoDetail(photo),
        onInterrupt: () =>
          resetInteractionState("wall-detail-focus-interrupt", {
            preserveWallOffset: wallReturnRef.current ? { ...wallReturnRef.current } : true,
          }),
      });
      return;
    }

    if (stage === 1) {
      interactionRef.current.corridorProgress = index;
      openPhotoDetail(photo);
      return;
    }

    scheduleLayoutUpdate();
    detailTimerRef.current = window.setTimeout(() => openPhotoDetail(photo), 180);
  }

  function pullPhotoFromCorridor(photo, point) {
    const index = visiblePhotos.findIndex((item) => item.id === photo.id);
    if (index < 0) return;

    killCorridorMotion();
    setInteractionMode("pulling", "corridor-pull-start");
    interactionRef.current.pulledIndex = index;
    interactionRef.current.corridorProgress = index;
    interactionRef.current.focusedIndex = index;
    interactionRef.current.focusedPhotoId = photo.id;
    interactionRef.current.hoveredPhotoId = photo.id;
    interactionRef.current.hoveredIndex = index;
    setPulledPhoto(photo);
    emitPhotoSpark(point, 30);
    emitCardTrail(point);
    animateToCurrentLayouts({
      duration: albumConfig.animation.pullCardDuration,
      ease: "expo.out",
      staggerAmount: 0.16,
      mode: "pulling",
      reason: "corridor-pull",
      onComplete: () => setInteractionMode("pulled", "corridor-pulled"),
      onInterrupt: () => resetInteractionState("corridor-pull-interrupt"),
    });
  }

  function putBackPulledPhoto() {
    if (interactionModeRef.current !== "pulled" && interactionModeRef.current !== "pulling") return;

    interactionRef.current.pulledIndex = null;
    interactionRef.current.focusedIndex = null;
    interactionRef.current.focusedPhotoId = null;
    interactionRef.current.hoveredPhotoId = null;
    interactionRef.current.hoveredIndex = null;
    setPulledPhoto(null);
    animateToCurrentLayouts({
      duration: 0.48,
      ease: "power3.out",
      staggerAmount: 0.1,
      mode: "transitioning",
      reason: "corridor-put-back",
      onComplete: () => setInteractionMode("idle", "corridor-put-back-complete"),
      onInterrupt: () => resetInteractionState("corridor-put-back-interrupt"),
    });
  }

  function handlePhotoSelect(photo, point) {
    if (isAnimating || isModalOpen) return;

    pointerRef.current = null;
    draggedRef.current = false;

    if (interactionModeRef.current !== "idle") {
      if (stage === 2 && interactionModeRef.current === "focused") {
        if (interactionRef.current.focusedPhotoId === photo.id) {
          closeWallFocus("wall-card-toggle-close");
          return;
        }
        focusWallPhoto(photo, point);
      }
      return;
    }

    const index = visiblePhotos.findIndex((item) => item.id === photo.id);
    if (index >= 0) {
      interactionRef.current.hoveredPhotoId = photo.id;
      interactionRef.current.hoveredIndex = index;
      scheduleLayoutUpdate();
      window.setTimeout(() => {
        if (
          interactionRef.current.hoveredPhotoId === photo.id &&
          interactionRef.current.hoveredIndex === index &&
          interactionRef.current.pulledIndex === null
        ) {
          interactionRef.current.hoveredPhotoId = null;
          interactionRef.current.hoveredIndex = null;
          scheduleLayoutUpdate();
        }
      }, 760);
    }

    if (stage === 1) {
      pullPhotoFromCorridor(photo, point);
      return;
    }

    if (stage === 3) {
      setInteractionMode("flipping", "flip-card");
      emitPhotoSpark(point, 22);
      const flipped = interactionRef.current.flippedPhotoIds;
      if (flipped.has(photo.id)) {
        flipped.delete(photo.id);
      } else {
        flipped.add(photo.id);
      }
      setFlipVersion((version) => version + 1);
      clearFlipTimer();
      flipTimerRef.current = window.setTimeout(() => {
        setInteractionMode("idle", "flip-complete");
      }, 280);
      return;
    }

    if (stage === 2) {
      focusWallPhoto(photo, point);
      return;
    }

    emitPhotoSpark(point, 24);
    focusPhotoBeforeDetail(photo);
  }

  function handlePhotoHover(photo, isHovering) {
    if (
      viewport.isMobile ||
      isModalOpen ||
      isAnimating ||
      interactionModeRef.current !== "idle"
    ) {
      return;
    }

    if (!isHovering) {
      if (interactionRef.current.hoveredPhotoId !== photo.id) return;
      interactionRef.current.hoveredPhotoId = null;
      interactionRef.current.hoveredIndex = null;
      scheduleLayoutUpdate();
      return;
    }

    const index = visiblePhotos.findIndex((item) => item.id === photo.id);
    if (index < 0) return;

    interactionRef.current.hoveredPhotoId = photo.id;
    interactionRef.current.hoveredIndex = index;
    scheduleLayoutUpdate();
  }

  function handleImageError(photoId) {
    setHiddenIds((current) => {
      const next = new Set(current);
      next.add(photoId);
      return next;
    });
  }

  function handlePointerDown(event) {
    if (isAnimating || isModalOpen || event.target.closest("[data-no-stage-click]")) return;
    const startedOnPhoto = Boolean(event.target.closest(".photo-card"));
    const mode = interactionModeRef.current;

    if (
      mode !== "idle" &&
      !(stage === 2 && mode === "focused" && !startedOnPhoto)
    ) {
      return;
    }

    if (stage === 1) {
      killCorridorMotion();
    }

    pointerRef.current = {
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      pointerId: event.pointerId,
      base: { ...interactionRef.current },
      startedOnPhoto,
    };
    draggedRef.current = false;
    if (!startedOnPhoto) {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  }

  function handlePointerMove(event) {
    if (isModalOpen) return;

    if (!pointerRef.current) {
      if (stage === 2 && !viewport.isMobile && interactionModeRef.current === "idle") {
        const photoAtPoint = findPhotoAtPoint(event.clientX, event.clientY);
        if (photoAtPoint) {
          const index = visiblePhotos.findIndex((item) => item.id === photoAtPoint.id);
          if (index >= 0 && interactionRef.current.hoveredPhotoId !== photoAtPoint.id) {
            interactionRef.current.hoveredPhotoId = photoAtPoint.id;
            interactionRef.current.hoveredIndex = index;
            scheduleLayoutUpdate();
          }
        } else if (interactionRef.current.hoveredPhotoId !== null) {
          interactionRef.current.hoveredPhotoId = null;
          interactionRef.current.hoveredIndex = null;
          scheduleLayoutUpdate();
        }
      }
      return;
    }

    const mode = interactionModeRef.current;
    if (mode !== "idle" && mode !== "dragging") return;

    const dx = event.clientX - pointerRef.current.x;
    const dy = event.clientY - pointerRef.current.y;
    const distance = Math.hypot(dx, dy);

    if (distance > albumConfig.animation.dragLimit) {
      draggedRef.current = true;
      if (interactionModeRef.current === "idle") {
        setInteractionMode("dragging", "pointer-drag");
      }
    }

    const interaction = interactionRef.current;
    const base = pointerRef.current.base;
    const sensitivity = viewport.isMobile ? 0.042 : 0.058;
    const maxTilt = albumConfig.animation.maxTilt;

    rotateXTo.current?.(clamp(-dy * sensitivity, -maxTilt, maxTilt));
    rotateYTo.current?.(clamp(dx * sensitivity, -maxTilt, maxTilt));

    if (stage === 0) {
      interaction.dragX = clamp(dx, viewport.isMobile ? -180 : -260, viewport.isMobile ? 180 : 260);
      interaction.dragY = clamp(dy, viewport.isMobile ? -160 : -220, viewport.isMobile ? 160 : 220);
    }

    if (stage === 1) {
      if (pulledPhoto) return;

      const now = performance.now();
      const deltaX = event.clientX - pointerRef.current.lastX;
      const deltaTime = Math.max(now - pointerRef.current.lastTime, 16);
      const velocityScale = albumConfig.animation.corridorVelocityScale * (viewport.isMobile ? 0.72 : 1);
      corridorVelocityRef.current = clamp(
        (-deltaX * velocityScale * 16) / deltaTime,
        -0.48,
        0.48,
      );
      interaction.corridorSpacingBoost = clamp(Math.abs(deltaX) / (viewport.isMobile ? 30 : 42), 0, 1);
      pointerRef.current.lastX = event.clientX;
      pointerRef.current.lastTime = now;

      interaction.corridorProgress = clamp(
        base.corridorProgress - dx / (viewport.isMobile ? 86 : 145),
        0,
        visiblePhotos.length - 1,
      );
    }

    if (stage === 2) {
      interaction.wallOffsetX = clamp(
        base.wallOffsetX + dx,
        viewport.isMobile ? -260 : -430,
        viewport.isMobile ? 260 : 430,
      );
      interaction.wallOffsetY = clamp(
        base.wallOffsetY + dy,
        viewport.isMobile ? -360 : -420,
        viewport.isMobile ? 360 : 420,
      );
    }

    if (stage === 3) {
      interaction.dragX = clamp(dx, viewport.isMobile ? -90 : -120, viewport.isMobile ? 90 : 120);
      interaction.dragY = clamp(dy, viewport.isMobile ? -80 : -100, viewport.isMobile ? 80 : 100);
    }

    scheduleLayoutUpdate();
  }

  function handleWheel(event) {
    if (
      isAnimating ||
      isModalOpen ||
      interactionModeRef.current !== "idle" ||
      stage !== 1 ||
      visiblePhotos.length === 0 ||
      pulledPhoto
    ) {
      return;
    }

    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    killCorridorMotion();
    setCorridorProgress(interactionRef.current.corridorProgress + delta / 260);
    corridorVelocityRef.current = clamp(delta / 1400, -0.26, 0.26);
    interactionRef.current.corridorSpacingBoost = clamp(Math.abs(delta) / 900, 0, 1);
    startCorridorInertia();
  }

  function finishPointer(event) {
    if (!pointerRef.current) return;

    const wasDrag = draggedRef.current;
    const startedOnPhoto = pointerRef.current.startedOnPhoto;
    pointerRef.current = null;
    draggedRef.current = false;
    if (!startedOnPhoto) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }

    gsap.to(boardRef.current, {
      rotationX: 0,
      rotationY: 0,
      duration: 0.82,
      ease: "elastic.out(1, 0.5)",
    });

    if (wasDrag) {
      if (stage === 1) {
        setInteractionMode("idle", "corridor-drag-release");
        startCorridorInertia();
        return;
      }

      if (stage === 0 || stage === 3) {
        interactionRef.current.dragX = 0;
        interactionRef.current.dragY = 0;
        scheduleLayoutUpdate();
      }
      setInteractionMode("idle", "drag-release");
      return;
    }

    if (!startedOnPhoto && !event.target.closest("[data-no-stage-click]")) {
      if (stage === 2 && interactionModeRef.current === "focused") {
        closeWallFocus("wall-blank-close-focus");
        return;
      }

      if (interactionModeRef.current !== "idle") return;

      const photoAtPoint = findPhotoAtPoint(event.clientX, event.clientY);
      if (photoAtPoint) {
        handlePhotoSelect(photoAtPoint, { x: event.clientX, y: event.clientY });
        return;
      }

      advanceStage({ x: event.clientX, y: event.clientY });
    }
  }

  return (
    <section
      className="album-stage"
      aria-label="可操作的照片空间"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onWheel={handleWheel}
    >
      <div className="album-perspective">
        <div ref={boardRef} className="album-board">
          {renderedPhotos.map((photo, index) => (
            <PhotoCard
              key={photo.id}
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              photo={photo}
              selected={
                photo.id === pulledPhoto?.id ||
                photo.id === focusedPhoto?.id ||
                (isModalOpen && photo.id === selectedPhoto?.id)
              }
              flipped={interactionRef.current.flippedPhotoIds.has(photo.id)}
              flipMode={stage === 3}
              onPhotoClick={handlePhotoSelect}
              onPhotoDetail={focusPhotoBeforeDetail}
              onPhotoHover={handlePhotoHover}
              onImageError={handleImageError}
            />
          ))}
        </div>
      </div>
      {stage === 1 && pulledPhoto && interactionMode === "pulled" ? (
        <div className="pulled-actions" data-no-stage-click>
          <button type="button" onClick={() => openPhotoDetail(pulledPhoto)}>
            查看回忆
          </button>
          <button type="button" onClick={putBackPulledPhoto}>
            放回长廊
          </button>
        </div>
      ) : null}
      {stage === 2 && focusedPhoto && interactionMode === "focused" ? (
        <div className="wall-focus-panel" data-no-stage-click>
          <button
            className="wall-focus-close"
            type="button"
            aria-label="收起聚焦卡片"
            onClick={() => closeWallFocus("wall-panel-close")}
          >
            ×
          </button>
          <p>MEMORY #{focusedPhoto.id}</p>
          <h2>{focusedDetail?.title}</h2>
          <time>{focusedDetail?.date}</time>
          <span>{focusedDetail?.description}</span>
          <div className="wall-focus-actions">
            <button type="button" onClick={() => openPhotoDetail(focusedPhoto)}>
              查看回忆
            </button>
            <button type="button" onClick={() => closeWallFocus("wall-action-return")}>
              收起
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
