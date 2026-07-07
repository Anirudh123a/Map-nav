import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="home-shell">
      <div className="brand-mark" style={{ fontSize: 20 }}>
        <span className="brand-mark__glyph" />
        Trailhead
      </div>
      <h1 className="home-title">Turn-by-turn navigation and live delivery tracking, built on open maps.</h1>
      <p className="home-subtitle">
        OpenStreetMap, OpenRouteService and Socket.io power real-time routes, ETAs, and driver
        tracking — no proprietary map SDK required.
      </p>
      <div className="home-actions">
        <Link to="/navigate" className="home-card glass">
          <span className="home-card__icon">🧭</span>
          <span className="home-card__title">Navigate</span>
          <span className="home-card__desc">Search a destination and get live turn-by-turn directions.</span>
        </Link>
        <Link to="/driver" className="home-card glass">
          <span className="home-card__icon">🚗</span>
          <span className="home-card__title">Driver mode</span>
          <span className="home-card__desc">Start a trip and broadcast your live location to a customer.</span>
        </Link>
        <Link to="/track" className="home-card glass">
          <span className="home-card__icon">📦</span>
          <span className="home-card__title">Track a delivery</span>
          <span className="home-card__desc">Follow a driver's live location, ETA and status in real time.</span>
        </Link>
      </div>
    </div>
  );
}
