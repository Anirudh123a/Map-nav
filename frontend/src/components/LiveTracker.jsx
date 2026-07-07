import { formatCoord, formatDistance, formatEta } from "../utils/format";

const STATUS_STEPS = [
  { key: "created", label: "Order placed" },
  { key: "accepted", label: "Driver assigned" },
  { key: "in_progress", label: "On the way" },
  { key: "completed", label: "Delivered" },
];

export default function LiveTracker({
  driverLocation,
  destinationLabel,
  remainingDistanceMeters,
  remainingSeconds,
  status = "created",
  connected,
}) {
  const activeIndex = STATUS_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="live-tracker">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <span className={`status-chip ${connected ? "is-live" : "is-offline"}`}>
          <span className="status-chip__dot" />
          {connected ? "Live" : "Reconnecting…"}
        </span>
        <span className="status-chip is-warning">
          <span className="status-chip__dot" />
          Arrives {formatEta(remainingSeconds)}
        </span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        {STATUS_STEPS.map((step, i) => (
          <div key={step.key} style={{ flex: 1, textAlign: "center", opacity: i <= activeIndex ? 1 : 0.35 }}>
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                margin: "0 auto 6px",
                background: i <= activeIndex ? "var(--route)" : "var(--text-muted)",
              }}
            />
            <div style={{ fontSize: 10.5, color: "var(--text-secondary)" }}>{step.label}</div>
          </div>
        ))}
      </div>

      <div className="stat-grid">
        <div className="stat-card" style={{ gridColumn: "span 2" }}>
          <span className="stat-card__label">Driver location</span>
          <span className="stat-card__value mono">
            {driverLocation ? `${formatCoord(driverLocation.lat)}, ${formatCoord(driverLocation.lng)}` : "Waiting for GPS…"}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Distance</span>
          <span className="stat-card__value mono">{formatDistance(remainingDistanceMeters)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Destination</span>
          <span className="stat-card__value" style={{ fontSize: 12.5 }}>
            {destinationLabel || "—"}
          </span>
        </div>
      </div>
    </div>
  );
}
