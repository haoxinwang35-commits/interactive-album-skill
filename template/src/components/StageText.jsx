import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function StageText({ stage, text }) {
  const cardRef = useRef(null);

  useEffect(() => {
    if (!cardRef.current) return;

    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 18, scale: 0.96, filter: "blur(8px)" },
      { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.72, ease: "power3.out" },
    );
  }, [stage]);

  if (!text) return null;

  return (
    <section
      className={`stage-text-shell stage-text-shell--${text.align}`}
      data-no-stage-click
    >
      <div ref={cardRef} className="stage-text">
        <p className="stage-text__kicker stage-pill">STAGE 0{stage + 1}</p>
        <h1 className="stage-title">{text.title}</h1>
        <p>{text.subtitle}</p>
        <span>{text.hint}</span>
      </div>
    </section>
  );
}
