export default function BottomPanel({ children, className = "" }) {
  return (
    <div className={`bottom-panel glass ${className}`}>
      <div className="bottom-panel__handle" />
      {children}
    </div>
  );
}
