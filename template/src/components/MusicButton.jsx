import { useEffect, useRef, useState } from "react";
import { albumConfig } from "../config.js";

export default function MusicButton() {
  const audioRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const audio = new Audio(albumConfig.music.src);
    audio.loop = true;
    audio.preload = "none";
    audioRef.current = audio;

    const handleError = () => {
      setIsPlaying(false);
      showNotice(albumConfig.music.missingText);
    };

    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.removeEventListener("error", handleError);
      audioRef.current = null;
      window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  function showNotice(message) {
    setNotice(message);
    window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(""), 2400);
  }

  async function toggleMusic() {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      showNotice(albumConfig.music.missingText);
    }
  }

  return (
    <div className="music-control">
      <button
        className={`music-button ${isPlaying ? "is-playing" : ""}`}
        type="button"
        aria-label={isPlaying ? "暂停背景音乐" : "播放背景音乐"}
        onClick={toggleMusic}
      >
        <span>{isPlaying ? "Ⅱ" : "♪"}</span>
      </button>
      {notice ? <span className="music-notice">{notice}</span> : null}
    </div>
  );
}
