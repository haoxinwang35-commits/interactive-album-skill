import { useEffect, useRef } from "react";
import { albumConfig } from "../config.js";

function drawHeart(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, 0.28);
  ctx.bezierCurveTo(-0.5, -0.18, -0.9, 0.2, -0.48, 0.58);
  ctx.bezierCurveTo(-0.24, 0.8, 0, 0.94, 0, 1);
  ctx.bezierCurveTo(0, 0.94, 0.24, 0.8, 0.48, 0.58);
  ctx.bezierCurveTo(0.9, 0.2, 0.5, -0.18, 0, 0.28);
  ctx.closePath();
  ctx.fillStyle = `rgba(255, 124, 177, ${alpha})`;
  ctx.shadowBlur = 6;
  ctx.shadowColor = "rgba(255, 112, 180, 0.35)";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

export default function ParticleBackground({ stage, enabled }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const ripplesRef = useRef([]);
  const burstsRef = useRef([]);
  const linksRef = useRef([]);
  const halosRef = useRef([]);
  const pointerRef = useRef({ x: -9999, y: -9999 });
  const glowRef = useRef({ x: -9999, y: -9999 });
  const stageRef = useRef(stage);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    if (!enabled) return undefined;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isPageVisible = !document.hidden;

    function resetParticles() {
      const isMobile = window.innerWidth <= 720;
      const starCount = isMobile
        ? albumConfig.particles.mobileCount
        : albumConfig.particles.desktopStarCount ?? albumConfig.particles.desktopCount;
      const floatCount = isMobile
        ? Math.round(albumConfig.particles.mobileCount * 0.32)
        : albumConfig.particles.desktopFloatCount ?? 54;
      const starColors = [
        [255, 244, 250],
        [225, 215, 255],
        [205, 226, 255],
        [255, 214, 238],
      ];

      const stars = Array.from({ length: starCount }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random(),
        vx: (Math.random() - 0.5) * 0.045,
        vy: -0.025 - Math.random() * 0.06,
        size: isMobile ? 0.72 + Math.random() * 1.25 : 0.8 + Math.random() * 1.4,
        alpha: isMobile ? 0.32 + Math.random() * 0.5 : 0.35 + Math.random() * 0.5,
        heart: false,
        color: starColors[index % starColors.length],
        drift: Math.random() * Math.PI * 2,
        twinkle: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.012,
      }));

      const floaters = Array.from({ length: floatCount }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * (isMobile ? 0.035 : 0.05),
        vy: -0.018 - Math.random() * (isMobile ? 0.035 : 0.055),
        size: isMobile ? 1.1 + Math.random() * 1.6 : 1.3 + Math.random() * 2.2,
        alpha: isMobile ? 0.22 + Math.random() * 0.34 : 0.25 + Math.random() * 0.4,
        heart: index % 3 !== 0,
        color: index % 3 === 0 ? [221, 204, 255] : [255, 168, 216],
        drift: Math.random() * Math.PI * 2,
        twinkle: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.005 + Math.random() * 0.009,
      }));

      particlesRef.current = [...stars, ...floaters];

      halosRef.current = Array.from({ length: isMobile ? 2 : 4 }, (_, index) => ({
        x: width * ([0.18, 0.78, 0.42, 0.86][index] ?? Math.random()),
        y: height * ([0.22, 0.72, 0.84, 0.28][index] ?? Math.random()),
        radius: Math.min(width, height) * (isMobile ? 0.34 + Math.random() * 0.14 : 0.42 + Math.random() * 0.18),
        phase: Math.random() * Math.PI * 2,
        speed: 0.0012 + Math.random() * 0.0014,
        color:
          index % 3 === 0
            ? [255, 92, 178]
            : index % 3 === 1
              ? [162, 104, 255]
              : [255, 172, 210],
      }));
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 720 ? 1.1 : 1.45);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      resetParticles();
    }

    function handlePointerMove(event) {
      pointerRef.current = { x: event.clientX, y: event.clientY };
    }

    function handlePointerDown(event) {
      if (ripplesRef.current.length > 2) {
        ripplesRef.current.shift();
      }

      ripplesRef.current.push({
        x: event.clientX,
        y: event.clientY,
        radius: 6,
        alpha: 0.6,
      });
    }

    function handleStageWave(event) {
      const { x = width * 0.5, y = height * 0.48 } = event.detail ?? {};
      ripplesRef.current.push({
        x,
        y,
        radius: 18,
        alpha: 0.54,
        speed: 9.8,
      });
    }

    function handlePhotoSpark(event) {
      const { x = width * 0.5, y = height * 0.5, count = 24 } = event.detail ?? {};
      const burstCount = Math.min(
        count,
        window.innerWidth <= 720
          ? albumConfig.particles.clickBurstMobile ?? 16
          : albumConfig.particles.clickBurstDesktop ?? 22,
      );

      for (let index = 0; index < burstCount; index += 1) {
        const angle = (Math.PI * 2 * index) / burstCount + Math.random() * 0.42;
        const speed = 0.8 + Math.random() * 1.8;
        burstsRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.3,
          life: 1,
          size: 1.4 + Math.random() * 2.8,
          heart: index % 6 === 0,
        });
      }

      const maxBurstCount = albumConfig.particles.maxBurstCount ?? 70;
      if (burstsRef.current.length > maxBurstCount) {
        burstsRef.current.splice(0, burstsRef.current.length - maxBurstCount);
      }
    }

    function handleClearTemporary() {
      ripplesRef.current = [];
      burstsRef.current = [];
      linksRef.current = [];
    }

    function handleCardTrail(event) {
      const { x = width * 0.5, y = height * 0.5, toX = width * 0.5, toY = height * 0.36 } =
        event.detail ?? {};
      const trailCount = window.innerWidth <= 720 ? 16 : 24;

      for (let index = 0; index < trailCount; index += 1) {
        const t = index / Math.max(trailCount - 1, 1);
        const spread = (Math.random() - 0.5) * 36;
        burstsRef.current.push({
          x: x + (toX - x) * t + spread,
          y: y + (toY - y) * t + (Math.random() - 0.5) * 22,
          vx: (Math.random() - 0.5) * 1.1,
          vy: -0.65 - Math.random() * 0.95,
          life: 0.92 - t * 0.26,
          size: 1.2 + Math.random() * 3,
          heart: index % 8 === 0,
        });
      }
    }

    function handleCardLinks(event) {
      const { points = [] } = event.detail ?? {};
      linksRef.current = points.slice(0, window.innerWidth <= 720 ? 12 : 18);
    }

    function render() {
      if (!isPageVisible) return;

      const intensity = 0.72 + stageRef.current * 0.025;
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#090310");
      gradient.addColorStop(0.45, "#14061d");
      gradient.addColorStop(1, "#020104");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const now = performance.now();
      for (const halo of halosRef.current) {
        halo.phase += halo.speed * 16;
        const breathe = 0.82 + Math.sin(halo.phase + now * 0.00008) * 0.18;
        const driftX = Math.cos(halo.phase * 0.8) * width * 0.018;
        const driftY = Math.sin(halo.phase * 0.72) * height * 0.016;
        const [r, g, b] = halo.color;
        const haloGradient = ctx.createRadialGradient(
          halo.x + driftX,
          halo.y + driftY,
          0,
          halo.x + driftX,
          halo.y + driftY,
          halo.radius * breathe,
        );
        haloGradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${width <= 720 ? 0.12 * intensity : 0.24 * intensity})`);
        haloGradient.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${width <= 720 ? 0.05 * intensity : 0.09 * intensity})`);
        haloGradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = haloGradient;
        ctx.fillRect(0, 0, width, height);
      }

      const glowA = ctx.createRadialGradient(width * 0.28, height * 0.22, 0, width * 0.28, height * 0.22, width * 0.55);
      glowA.addColorStop(0, `rgba(255, 96, 174, ${0.16 * intensity})`);
      glowA.addColorStop(1, "rgba(255, 96, 174, 0)");
      ctx.fillStyle = glowA;
      ctx.fillRect(0, 0, width, height);

      const glowB = ctx.createRadialGradient(width * 0.78, height * 0.72, 0, width * 0.78, height * 0.72, width * 0.52);
      glowB.addColorStop(0, `rgba(156, 95, 255, ${0.14 * intensity})`);
      glowB.addColorStop(1, "rgba(156, 95, 255, 0)");
      ctx.fillStyle = glowB;
      ctx.fillRect(0, 0, width, height);

      const pointer = pointerRef.current;
      glowRef.current.x += (pointer.x - glowRef.current.x) * 0.055;
      glowRef.current.y += (pointer.y - glowRef.current.y) * 0.055;

      if (albumConfig.particles.mouseGlow && glowRef.current.x > -100) {
        const pointerRadius = width <= 720 ? width * 0.13 : width * 0.2;
        const pointerGlow = ctx.createRadialGradient(
          glowRef.current.x,
          glowRef.current.y,
          0,
          glowRef.current.x,
          glowRef.current.y,
          pointerRadius,
        );
        pointerGlow.addColorStop(0, width <= 720 ? "rgba(255, 150, 212, 0.055)" : "rgba(255, 150, 212, 0.28)");
        pointerGlow.addColorStop(0.45, width <= 720 ? "rgba(179, 118, 255, 0.024)" : "rgba(179, 118, 255, 0.12)");
        pointerGlow.addColorStop(1, "rgba(179, 118, 255, 0)");
        ctx.fillStyle = pointerGlow;
        ctx.fillRect(0, 0, width, height);
      }

      const linkPoints = linksRef.current;
      if (linkPoints.length > 1) {
        ctx.save();
        ctx.lineWidth = 0.8;
        for (let index = 0; index < linkPoints.length; index += 1) {
          const current = linkPoints[index];
          for (let nextIndex = index + 1; nextIndex < Math.min(linkPoints.length, index + 4); nextIndex += 1) {
            const next = linkPoints[nextIndex];
            const distance = Math.hypot(current.x - next.x, current.y - next.y);
            const limit = width <= 720 ? 138 : 220;
            if (distance > limit) continue;

            const midX = (current.x + next.x) / 2;
            const midY = (current.y + next.y) / 2;
            const pointerDistance = Math.hypot(midX - pointer.x, midY - pointer.y);
            const alpha = Math.max(0.035, 0.12 - distance / limit * 0.09) + (pointerDistance < 120 ? 0.055 : 0);
            ctx.beginPath();
            ctx.moveTo(current.x, current.y);
            ctx.lineTo(next.x, next.y);
            ctx.strokeStyle = `rgba(255, 178, 224, ${alpha})`;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      for (const particle of particlesRef.current) {
        particle.drift += 0.002 + particle.z * 0.002;
        particle.twinkle += particle.twinkleSpeed;
        particle.x += particle.vx + Math.sin(particle.drift) * 0.035;
        particle.y += particle.vy * intensity;

        const dx = particle.x - pointer.x;
        const dy = particle.y - pointer.y;
        const distance = Math.hypot(dx, dy);

        if (distance < 82) {
          const push = (82 - distance) / 82;
          particle.x += (dx / Math.max(distance, 1)) * push * 0.42;
          particle.y += (dy / Math.max(distance, 1)) * push * 0.42;
        }

        if (particle.y < -20) {
          particle.y = height + 20;
          particle.x = Math.random() * width;
        }
        if (particle.x < -30) particle.x = width + 30;
        if (particle.x > width + 30) particle.x = -30;

        const twinkleAlpha = particle.alpha * (0.72 + Math.sin(particle.twinkle) * 0.28);

        if (particle.heart) {
          drawHeart(ctx, particle.x, particle.y, particle.size * 0.98, twinkleAlpha * 0.68);
        } else {
          const [r, g, b] = particle.color ?? [255, 236, 246];
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${twinkleAlpha})`;
          ctx.shadowBlur = 5;
          ctx.shadowColor = "rgba(255, 138, 198, 0.42)";
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      ripplesRef.current = ripplesRef.current.filter((ripple) => ripple.alpha > 0.03);
      for (const ripple of ripplesRef.current) {
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 160, 214, ${ripple.alpha})`;
        ctx.lineWidth = 1.8;
        ctx.shadowBlur = 14;
        ctx.shadowColor = "rgba(255, 112, 188, 0.52)";
        ctx.stroke();
        ripple.radius += ripple.speed ?? 7.2;
        ripple.alpha *= 0.885;
      }
      ctx.shadowBlur = 0;

      burstsRef.current = burstsRef.current.filter((spark) => spark.life > 0.04);
      for (const spark of burstsRef.current) {
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.012;
        spark.life *= 0.925;

        if (spark.heart) {
          drawHeart(ctx, spark.x, spark.y, spark.size * 0.54, spark.life * 0.5);
        } else {
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 198, 231, ${spark.life * 0.86})`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = "rgba(255, 105, 190, 0.58)";
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(render);
    }

    function handleVisibilityChange() {
      isPageVisible = !document.hidden;

      if (isPageVisible) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(rafId);
      }
    }

    resize();
    render();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("memory-stage-wave", handleStageWave);
    window.addEventListener("memory-photo-spark", handlePhotoSpark);
    window.addEventListener("memory-card-trail", handleCardTrail);
    window.addEventListener("memory-card-links", handleCardLinks);
    window.addEventListener("memory-clear-temporary", handleClearTemporary);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("memory-stage-wave", handleStageWave);
      window.removeEventListener("memory-photo-spark", handlePhotoSpark);
      window.removeEventListener("memory-card-trail", handleCardTrail);
      window.removeEventListener("memory-card-links", handleCardLinks);
      window.removeEventListener("memory-clear-temporary", handleClearTemporary);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="particle-background" aria-hidden="true" />;
}
