import { formatDistance } from "../utils/format";

const MANEUVER_ICONS = {
  "turn-left": "↰",
  "turn-right": "↱",
  "turn-sharp-left": "↰",
  "turn-sharp-right": "↱",
  "turn-slight-left": "↖",
  "turn-slight-right": "↗",
  "continue": "↑",
  "straight": "↑",
  "roundabout": "↻",
  "arrive": "🏁",
  "depart": "●",
  default: "↑",
};

function iconFor(step) {
  const type = (step?.type ?? "").toString();
  return MANEUVER_ICONS[type] || MANEUVER_ICONS[step?.instruction?.split(" ")[0]?.toLowerCase()] || MANEUVER_ICONS.default;
}

/**
 * The Google-Maps-style banner pinned to the top of the screen while
 * turn-by-turn guidance is active: next maneuver distance + instruction + road name.
 */
export default function Navigation({ step, roadName, arrived }) {
  if (arrived) {
    return (
      <div className="nav-banner glass">
        <div className="nav-banner__icon">🏁</div>
        <div>
          <div className="nav-banner__distance">You've arrived</div>
          <div className="nav-banner__instruction">{roadName || "Destination reached"}</div>
        </div>
      </div>
    );
  }

  if (!step) return null;

  return (
    <div className="nav-banner glass">
      <div className="nav-banner__icon" aria-hidden>
        {iconFor(step)}
      </div>
      <div>
        <div className="nav-banner__distance">{formatDistance(step.distanceMeters)}</div>
        <div className="nav-banner__instruction">
          {step.instruction}
          {roadName ? ` · ${roadName}` : ""}
        </div>
      </div>
    </div>
  );
}
