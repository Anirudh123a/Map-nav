import { formatDistance, formatDuration, formatEta, formatSpeed } from "../utils/format";

export default function RouteInfo({
  destinationLabel,
  remainingDistanceMeters,
  remainingSeconds,
  totalDistanceMeters,
  currentSpeed,
  navigationStatus = "idle", // idle | routing | navigating | rerouting | arrived
}) {
  return (
    <div className="route-info">
      <div className="route-summary">
        <div>
          <div className="route-summary__eta">
            {formatDuration(remainingSeconds)}
            <span className="route-summary__eta-unit">left</span>
          </div>
          <div className="route-summary__meta">
            <span>Arrives {formatEta(remainingSeconds)}</span>
            <span className="route-summary__dest">{destinationLabel || "Choose a destination"}</span>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card__label">Remaining</span>
          <span className="stat-card__value mono">{formatDistance(remainingDistanceMeters)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Total</span>
          <span className="stat-card__value mono">{formatDistance(totalDistanceMeters)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Speed</span>
          <span className="stat-card__value mono">{formatSpeed(currentSpeed)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Status</span>
          <span className="stat-card__value" style={{ textTransform: "capitalize" }}>
            {navigationStatus === "rerouting" ? "Rerouting…" : navigationStatus}
          </span>
        </div>
      </div>
    </div>
  );
}
