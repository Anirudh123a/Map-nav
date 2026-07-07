const icons = {
  recenter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  follow: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12 2l4 8H8l4-8z" fill="currentColor" />
      <circle cx="12" cy="16" r="5" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  theme: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36A5.5 5.5 0 1113.36 3.1 9.13 9.13 0 0012 3z"
        fill="currentColor"
      />
    </svg>
  ),
  fullscreen: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  fit: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M9 12h6M12 9v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  reset: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 12a8 8 0 1 1 2.7 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M4 16v-4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

function ControlButton({ icon, label, active, onClick }) {
  return (
    <div style={{ position: "relative" }}>
      <button
        className={`fab glass${active ? " is-active" : ""}`}
        onClick={onClick}
        aria-label={label}
        title={label}
      >
        {icons[icon]}
      </button>
    </div>
  );
}

/**
 * Vertical stack of floating map controls.
 * `visible` lets callers hide controls that don't apply to the current page
 * (e.g. no "fit route" button before a route exists).
 */
export default function FloatingControls({
  onRecenter,
  onToggleFollow,
  following,
  onToggleTheme,
  theme,
  onFullscreen,
  onFitRoute,
  onResetRoute,
  showRouteControls = false,
}) {
  return (
    <div className="overlay-right">
      <ControlButton icon="recenter" label="Recenter on me" onClick={onRecenter} />
      <ControlButton icon="follow" label="Follow me" active={following} onClick={onToggleFollow} />
      <ControlButton
        icon="theme"
        label={theme === "dark" ? "Switch to light map" : "Switch to dark map"}
        onClick={onToggleTheme}
      />
      <ControlButton icon="fullscreen" label="Full screen" onClick={onFullscreen} />
      {showRouteControls && (
        <>
          <ControlButton icon="fit" label="Fit route to screen" onClick={onFitRoute} />
          <ControlButton icon="reset" label="Reset route" onClick={onResetRoute} />
        </>
      )}
    </div>
  );
}
