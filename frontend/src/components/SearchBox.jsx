import { useEffect, useRef, useState } from "react";
import { searchPlaces } from "../services/geocodeService";
import { debounce } from "../utils/format";
import { addRecentSearch, getRecentSearches } from "../services/locationService";

export default function SearchBox({ placeholder = "Where to?", onSelect, autoFocus = false }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const abortRef = useRef(null);
  const debouncedSearch = useRef(
    debounce(async (q) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const res = await searchPlaces(q, { signal: controller.signal });
        setResults(res);
      } catch (err) {
        if (err.name !== "AbortError") console.error("[search] failed", err);
      } finally {
        setLoading(false);
      }
    }, 350)
  ).current;

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    debouncedSearch(query);
  }, [query]);

  const recents = query.trim().length === 0 ? getRecentSearches().slice(0, 5) : [];
  const list = query.trim().length === 0 ? recents : results;

  const handleSelect = (place) => {
    setQuery(place.title);
    setOpen(false);
    addRecentSearch(place);
    onSelect?.(place);
  };

  const handleKeyDown = (e) => {
    if (!open || list.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, list.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      handleSelect(list[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="search-bar glass">
      <div className="search-bar__row">
        <span className="search-bar__icon" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <input
          className="search-bar__input"
          placeholder={placeholder}
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label="Search destination"
        />
        {query && (
          <button
            className="search-bar__clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setResults([]);
            }}
          >
            ✕
          </button>
        )}
      </div>

      {open && (query.trim().length > 0 || recents.length > 0) && (
        <div className="search-suggestions">
          {loading && <div className="search-empty">Searching…</div>}
          {!loading && list.length === 0 && <div className="search-empty">No places found.</div>}
          {!loading &&
            list.map((place, i) => (
              <div
                key={place.id}
                className={`search-suggestion-item${i === activeIndex ? " is-active" : ""}`}
                onClick={() => handleSelect(place)}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <span className="search-suggestion-item__icon" aria-hidden>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 22s7-7.4 7-12.5A7 7 0 105 9.5C5 14.6 12 22 12 22z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </span>
                <div>
                  <div className="search-suggestion-item__title">{place.title}</div>
                  <div className="search-suggestion-item__subtitle">{place.subtitle}</div>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
