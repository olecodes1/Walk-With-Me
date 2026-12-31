import { useEffect } from "react";
import { READING_SITES } from "../../utils/preferences";

/** Asks the reader once where they want to read the Bible online. */
export default function BibleSiteModal({ open, reference, onSelect, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="selah-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="selah-modal" role="dialog" aria-modal="true" aria-labelledby="bible-site-title">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
          <div>
            <p className="eyebrow mb-1">Read online</p>
            <h2 id="bible-site-title" className="h4 mb-1">
              Where do you read the Bible?
            </h2>
            <p className="text-muted-2 small mb-0">
              Choose a website or app{reference ? ` for ${reference}` : ""}. Walk With Me will remember your
              choice. You can change it in Settings at any time.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <div className="d-grid gap-2 mt-3">
          {READING_SITES.map((site) => (
            <button
              key={site.id}
              type="button"
              className="start-option"
              onClick={() => onSelect(site.id)}
            >
              <span className="d-flex align-items-start gap-3">
                <span className="radio-dot mt-1" aria-hidden="true" />
                <span className="flex-grow-1 text-start">
                  <span className="d-block fw-semibold">
                    <i className="bi bi-book me-2" aria-hidden="true" />
                    {site.name}
                  </span>
                  <span className="d-block small text-muted-2 mt-1">{site.hint}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
