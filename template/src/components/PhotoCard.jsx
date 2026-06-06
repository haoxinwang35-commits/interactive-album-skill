import { forwardRef, useEffect, useRef, useState } from "react";
import { albumConfig } from "../config.js";
import { getPhotoDetail } from "../config.js";

const PhotoCard = forwardRef(function PhotoCard(
  { photo, selected, flipped, flipMode, onPhotoClick, onPhotoDetail, onPhotoHover, onImageError },
  ref,
) {
  const cardRef = useRef(null);
  const pointerRef = useRef(null);
  const movedRef = useRef(false);
  const [currentSrc, setCurrentSrc] = useState(photo.src);
  const [imageStatus, setImageStatus] = useState("optimized");
  const [clickPulse, setClickPulse] = useState(false);

  useEffect(() => {
    setCurrentSrc(photo.src);
    setImageStatus("optimized");
  }, [photo.src]);

  useEffect(() => {
    if (!clickPulse) return undefined;

    const timeoutId = window.setTimeout(() => {
      setClickPulse(false);
    }, 860);

    return () => window.clearTimeout(timeoutId);
  }, [clickPulse]);

  function handlePointerDown(event) {
    if (imageStatus === "failed") return;

    pointerRef.current = {
      x: event.clientX,
      y: event.clientY,
    };
    movedRef.current = false;
  }

  function handlePointerMove(event) {
    if (!pointerRef.current) return;

    const distance = Math.hypot(
      event.clientX - pointerRef.current.x,
      event.clientY - pointerRef.current.y,
    );

    if (distance > albumConfig.animation.dragLimit) {
      movedRef.current = true;
    }
  }

  function handlePointerUp(event) {
    if (!pointerRef.current) return;

    const wasDrag = movedRef.current;
    pointerRef.current = null;
    movedRef.current = false;

    if (!wasDrag) {
      event.stopPropagation();
      setClickPulse(false);
      requestAnimationFrame(() => setClickPulse(true));
      const rect = cardRef.current?.getBoundingClientRect();
      onPhotoClick(
        { ...photo, src: currentSrc },
        rect
          ? {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            }
          : { x: event.clientX, y: event.clientY },
      );
    }
  }

  function handleDoubleClick(event) {
    event.stopPropagation();
    onPhotoDetail({ ...photo, src: currentSrc });
  }

  function handleDetailButton(event) {
    event.stopPropagation();
    onPhotoDetail({ ...photo, src: currentSrc });
  }

  function handlePointerCancel(event) {
    pointerRef.current = null;
    movedRef.current = false;
  }

  function handleImageError() {
    if (photo.fallbackSrc && imageStatus === "optimized") {
      setImageStatus("original");
      setCurrentSrc(photo.fallbackSrc);
      return;
    }

    setImageStatus("failed");
    onImageError(photo.id);
  }

  function shouldFallbackFromLoadedImage(image) {
    if (imageStatus !== "optimized" && imageStatus !== "original") return false;

    try {
      const canvas = document.createElement("canvas");
      const size = 12;
      const context = canvas.getContext("2d", { willReadFrequently: true });

      canvas.width = size;
      canvas.height = size;
      context.drawImage(image, 0, 0, size, size);

      const pixels = context.getImageData(0, 0, size, size).data;
      let brightnessTotal = 0;
      let brightnessSquareTotal = 0;

      for (let index = 0; index < pixels.length; index += 4) {
        const brightness = (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 3;
        brightnessTotal += brightness;
        brightnessSquareTotal += brightness * brightness;
      }

      const pixelCount = pixels.length / 4;
      const averageBrightness = brightnessTotal / pixelCount;
      const variance = brightnessSquareTotal / pixelCount - averageBrightness * averageBrightness;
      return averageBrightness < 8 || averageBrightness > 248 || variance < 2.5;
    } catch {
      return false;
    }
  }

  function handleImageLoad(event) {
    if (shouldFallbackFromLoadedImage(event.currentTarget)) {
      if (imageStatus === "optimized" && photo.fallbackSrc) {
        setImageStatus("original");
        setCurrentSrc(photo.fallbackSrc);
        return;
      }

      setImageStatus("failed");
      onImageError(photo.id);
      return;
    }

    setImageStatus("loaded");
  }

  const detail = getPhotoDetail(photo.id);

  function handlePointerEnter(event) {
    if (event.pointerType !== "mouse") return;
    onPhotoHover?.({ ...photo, src: currentSrc }, true);
  }

  function handlePointerLeave(event) {
    if (event.pointerType !== "mouse") return;
    onPhotoHover?.({ ...photo, src: currentSrc }, false);
  }

  if (imageStatus === "failed") {
    return null;
  }

  return (
    <article
      ref={(element) => {
        cardRef.current = element;
        if (typeof ref === "function") {
          ref(element);
        } else if (ref) {
          ref.current = element;
        }
      }}
      className={`photo-card ${selected ? "is-selected" : ""} ${
        clickPulse ? "is-click-pulse" : ""
      } ${flipped ? "is-flipped" : ""} ${
        imageStatus === "loaded" ? "is-loaded" : "is-loading"
      }`}
      data-image-status={imageStatus}
      data-photo-id={photo.id}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={handleDoubleClick}
    >
      <div className="photo-card__inner">
        <div className="photo-card__face photo-card__front">
          <div className="photo-card__shine" />
          <img
            src={currentSrc}
            alt={photo.alt}
            loading="eager"
            decoding="async"
            draggable="false"
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
          <div className="photo-card__reflection" />
        </div>

        {flipMode ? (
          <div className="photo-card__face photo-card__back">
            <p>MEMORY #{photo.id}</p>
            <h3>{detail.title}</h3>
            <time>{detail.date}</time>
            <span>{detail.description}</span>
            <button type="button" onPointerUp={handleDetailButton}>
              查看详情
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
});

export default PhotoCard;
