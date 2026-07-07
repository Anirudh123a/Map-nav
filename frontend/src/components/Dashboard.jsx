import { formatCoord, formatDistance, formatDuration, formatEta, formatSpeed } from "../utils/format";

export default function Dashboard({
  position,
  connected,
  navigationStatus,
  remainingDistanceMeters,
  remainingSeconds,
  tripStatus, // 'idle' | 'in_progress' | 'paused' | 'completed'
  onStart,
  onPause,
  onStop,
}) {
  const isRunning = tripStatus === "in_progress";
  const isPaused = tripStatus === "paused";

  return (
    <div className="dashboard-card">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span className={`status-chip ${connected ? "is-live" : "is-offline"}`}>
          <span className="status-chip__dot" />
          {connected ? "Connected" : "Offline"}
        </span>
        <span className={`status-chip ${isRunning ? "is-live" : isPaused ? "is-warning" : "is-offline"}`}>
          <span className="status-chip__dot" />
          {tripStatus === "idle" ? "Not on trip" : tripStatus.replace("_", " ")}
        </span>
      </div>

      <div className="stat-grid" style={{ marginTop: 14 }}>
        <div className="stat-card">
          <span className="stat-card__label">Speed</span>
          <span className="stat-card__value mono">{formatSpeed(position?.speed)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Accuracy</span>
          <span className="stat-card__value mono">
            {position?.accuracy ? `±${Math.round(position.accuracy)} m` : "—"}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Remaining</span>
          <span className="stat-card__value mono">{formatDistance(remainingDistanceMeters)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">ETA</span>
          <span className="stat-card__value mono">{formatEta(remainingSeconds)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Travel time</span>
          <span className="stat-card__value mono">{formatDuration(remainingSeconds)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Nav status</span>
          <span className="stat-card__value" style={{ textTransform: "capitalize" }}>
            {navigationStatus}
          </span>
        </div>
        <div className="stat-card" style={{ gridColumn: "span 2" }}>
          <span className="stat-card__label">Location</span>
          <span className="stat-card__value mono">
            {position ? `${formatCoord(position.lat)}, ${formatCoord(position.lng)}` : "—"}
          </span>
        </div>
      </div>

      <div className="panel-actions" style={{ marginTop: 14 }}>
        {!isRunning && (
          <button className="btn btn-primary" onClick={onStart} disabled={tripStatus === "completed"}>
            {isPaused ? "Resume" : "Start trip"}
          </button>
        )}
        {isRunning && (
          <button className="btn btn-secondary" onClick={onPause}>
            Pause
          </button>
        )}
        <button className="btn btn-danger" onClick={onStop} disabled={tripStatus === "idle"}>
          Stop
        </button>
      </div>
    </div>
  );
}
