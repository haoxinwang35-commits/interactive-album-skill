import { useEffect, useMemo, useState } from "react";
import { albumConfig, createPhotoCandidates } from "./config.js";
import AlbumStage from "./components/AlbumStage.jsx";
import DetailModal from "./components/DetailModal.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import MusicButton from "./components/MusicButton.jsx";
import ParticleBackground from "./components/ParticleBackground.jsx";
import StageText from "./components/StageText.jsx";
import { STAGE_COUNT } from "./layouts/stageLayouts.js";

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [stage, setStage] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let isAlive = true;
    const candidates = createPhotoCandidates();

    setPhotos(candidates);
    setSelectedPhoto(candidates[albumConfig.defaultHeroIndex] ?? candidates[0] ?? null);

    const progressTimer = window.setTimeout(() => {
      if (!isAlive) return;
      setProgress(100);
    }, 180);

    const loadingTimer = window.setTimeout(() => {
      if (!isAlive) return;
      setIsLoading(false);
    }, 520);

    return () => {
      isAlive = false;
      window.clearTimeout(progressTimer);
      window.clearTimeout(loadingTimer);
    };
  }, []);

  const stageText = useMemo(() => albumConfig.stageTexts[stage], [stage]);

  function handleTextAdvance() {
    if (isAnimating || isModalOpen || photos.length === 0) return;
    setStage((stage + 1) % STAGE_COUNT);
  }

  function handlePhotoDetailRequest(photo) {
    if (isAnimating || isModalOpen || photos.length === 0) return;

    setSelectedPhoto(photo);
    setIsModalOpen(true);
  }

  function handleDetailClose() {
    setIsModalOpen(false);
  }

  return (
    <main
      className={`app-shell stage-${stage} ${isModalOpen ? "is-modal-open" : ""}`}
      aria-label={albumConfig.pageTitle}
    >
      <ParticleBackground stage={stage} enabled={albumConfig.particles.enabled} />

      <div className="top-bar" data-no-stage-click>
        <div className="brand-mark">
          <span>ALBUM</span>
          <small>Memory Galaxy</small>
        </div>
        <MusicButton />
      </div>

      <AlbumStage
        photos={photos}
        stage={stage}
        setStage={setStage}
        isAnimating={isAnimating}
        setIsAnimating={setIsAnimating}
        selectedPhoto={selectedPhoto}
        isModalOpen={isModalOpen}
        onPhotoDetailRequest={handlePhotoDetailRequest}
      />

      <StageText stage={stage} text={stageText} onAdvance={handleTextAdvance} />

      <div className="interaction-hint" data-no-stage-click>
        <span>点击切换场景</span>
        <span>拖动浏览照片</span>
        <span>点击抽卡/翻卡</span>
      </div>

      {!isLoading && photos.length === 0 ? (
        <div className="empty-state">还没有找到可以展示的照片</div>
      ) : null}

      <DetailModal
        open={isModalOpen}
        photo={selectedPhoto}
        onClose={handleDetailClose}
      />

      <LoadingScreen visible={isLoading} progress={progress} />
    </main>
  );
}
