export default function LoadingScreen({ visible, progress }) {
  if (!visible) return null;

  return (
    <div className="loading-screen">
      <div className="loading-orbit">
        <span />
        <span />
        <span />
      </div>
      <p>正在点亮相册 {progress}%</p>
    </div>
  );
}
