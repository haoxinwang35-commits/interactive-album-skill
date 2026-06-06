import { useEffect, useRef } from "react";
import gsap from "gsap";
import { albumConfig } from "../config.js";
import { getPhotoDetail } from "../config.js";

export default function DetailModal({ open, photo, onClose }) {
  const layerRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!open || !layerRef.current || !cardRef.current) return;

    gsap.fromTo(
      layerRef.current,
      { opacity: 0 },
      { opacity: 1, duration: albumConfig.animation.modalDuration, ease: "power2.out" },
    );
    gsap.fromTo(
      cardRef.current,
      { y: 32, scale: 0.94, opacity: 0, filter: "blur(12px)" },
      { y: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 0.7, ease: "power3.out" },
    );
  }, [open]);

  if (!open || !photo) return null;

  const detail = getPhotoDetail(photo.id);

  return (
    <div ref={layerRef} className="detail-layer" data-no-stage-click>
      <article ref={cardRef} className="detail-card">
        <button className="detail-close" type="button" aria-label="关闭详情" onClick={onClose}>
          ×
        </button>
        <img className="detail-photo" src={photo.src} alt={photo.alt} />
        <div className="detail-content">
          <p className="detail-kicker">MEMORY #{photo.id}</p>
          <h2>{detail.title}</h2>
          <time>{detail.date}</time>
          <p>{detail.description}</p>
        </div>
      </article>
    </div>
  );
}
