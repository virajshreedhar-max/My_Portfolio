import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { copy, profile } from "../data";
import { getSignatures } from "../signature";
import { profilePhoto } from "../derived";

interface ContactDeskProps {
  compact: boolean;
  onOpenResumeBook: () => void;
}

interface ItemPos {
  x: number;
  y: number;
  rot: number;
  z: number;
}

// Desk is ~686 x 549 px on desktop. Items sit in clear tracks so nothing
// covers another card's text: book | stamp | polaroid on top, card and
// sticky in the lower half, GitHub sticker tucked under the polaroid.
const DESKTOP_LAYOUT: Record<string, ItemPos> = {
  book: { x: 3, y: 7, rot: -5, z: 2 },
  polaroid: { x: 63, y: 5, rot: 6, z: 3 },
  linkedin: { x: 33, y: 10, rot: 7, z: 5 },
  sticky: { x: 34, y: 35, rot: -3, z: 6 },
  github: { x: 76, y: 45, rot: -8, z: 7 },
  card: { x: 4, y: 67, rot: -3, z: 4 },
};

// Desk is ~350 x 437 px on phones: two top items, sticky + stickers in the
// middle band, business card across the bottom.
const PHONE_LAYOUT: Record<string, ItemPos> = {
  book: { x: 2, y: 2, rot: -4, z: 2 },
  polaroid: { x: 54, y: 1, rot: 5, z: 3 },
  linkedin: { x: 80, y: 39, rot: 7, z: 5 },
  github: { x: 78, y: 54, rot: -8, z: 6 },
  sticky: { x: 2, y: 41, rot: 3, z: 4 },
  card: { x: 21, y: 72, rot: -2, z: 7 },
};

export function ContactDesk({ compact, onOpenResumeBook }: ContactDeskProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Record<string, ItemPos>>(
    compact ? PHONE_LAYOUT : DESKTOP_LAYOUT
  );
  const [, setTopZ] = useState(10);
  const [copied, setCopied] = useState(false);

  const sigs = getSignatures();

  useEffect(() => {
    setItems(compact ? PHONE_LAYOUT : DESKTOP_LAYOUT);
  }, [compact]);

  const dragRef = useRef<{
    id: string | null;
    pointerId: number;
    captured: boolean;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    maxDistPx: number;
    suppressClickUntil: number;
  }>({
    id: null,
    pointerId: -1,
    captured: false,
    startClientX: 0,
    startClientY: 0,
    startX: 0,
    startY: 0,
    maxDistPx: 0,
    suppressClickUntil: 0,
  });

  const bringToFront = (id: string) => {
    setTopZ((prev) => {
      const next = prev + 1;
      setItems((cur) => ({
        ...cur,
        [id]: { ...cur[id], z: next },
      }));
      return next;
    });
  };

  const handlePointerDown =
    (id: string) => (e: ReactPointerEvent<HTMLElement>) => {
      const surf = surfaceRef.current;
      if (!surf) return;
      bringToFront(id);
      const cur = items[id];
      dragRef.current = {
        id,
        pointerId: e.pointerId,
        captured: false,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startX: cur.x,
        startY: cur.y,
        maxDistPx: 0,
        suppressClickUntil: dragRef.current.suppressClickUntil,
      };
    };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    const surf = surfaceRef.current;
    if (!d.id || !surf) return;
    const dxPx = e.clientX - d.startClientX;
    const dyPx = e.clientY - d.startClientY;
    const distPx = Math.hypot(dxPx, dyPx);
    if (distPx > d.maxDistPx) d.maxDistPx = distPx;

    // Only capture pointer & move once dragged ≥ 5px so normal clicks hit native <a> cleanly
    if (distPx < 5) return;

    if (!d.captured) {
      try {
        e.currentTarget.setPointerCapture(d.pointerId);
        d.captured = true;
      } catch {
        // ignore
      }
    }

    const rect = surf.getBoundingClientRect();
    const dxPct = (dxPx / rect.width) * 100;
    const dyPct = (dyPx / rect.height) * 100;

    const nx = Math.max(-4, Math.min(88, d.startX + dxPct));
    const ny = Math.max(-4, Math.min(82, d.startY + dyPct));

    const activeId = d.id;
    setItems((cur) => ({
      ...cur,
      [activeId]: { ...cur[activeId], x: nx, y: ny },
    }));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d.id) return;
    if (d.captured) {
      try {
        e.currentTarget.releasePointerCapture(d.pointerId);
      } catch {
        // ignore
      }
    }
    if (d.maxDistPx >= 6) {
      d.suppressClickUntil = performance.now() + 240;
    }
    d.id = null;
    d.captured = false;
  };

  const guardLinkClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (performance.now() < dragRef.current.suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const guardButtonClick =
    (action?: () => void) => (e: ReactMouseEvent<HTMLElement>) => {
      if (performance.now() < dragRef.current.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (action) action();
    };

  const handleKeyActivate =
    (action?: () => void) => (e: React.KeyboardEvent) => {
      if (!action) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        action();
      }
    };

  const copyEmail = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(profile.links.email)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => {
          window.location.href = `mailto:${profile.links.email}`;
        });
    } else {
      window.location.href = `mailto:${profile.links.email}`;
    }
  };

  const itemStyle = (id: string) => {
    const p = items[id];
    return {
      left: `${p.x}%`,
      top: `${p.y}%`,
      zIndex: p.z,
      transform: `rotate(${p.rot}deg)`,
    };
  };

  return (
    <div
      ref={surfaceRef}
      className="contact-desk"
      aria-label="Interactive contact desk — drag items or click to open"
    >
      {/* 1. Resume Book */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Open interactive resume book"
        className="desk-item desk-book"
        style={itemStyle("book")}
        onPointerDown={handlePointerDown("book")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={guardButtonClick(onOpenResumeBook)}
        onKeyDown={handleKeyActivate(onOpenResumeBook)}
      >
        <span className="desk-book__spine" aria-hidden="true">
          RESUME · {copy.year}
        </span>
        <div className="desk-book__cover">
          <div className="desk-book__frame">
            <img
              src={sigs.gold}
              alt=""
              className="desk-book__sig"
              draggable={false}
            />
            <span className="desk-book__role">{profile.role}</span>
            <span className="desk-book__cta">Open the book ↗</span>
          </div>
        </div>
        <span className="desk-book__ribbon" aria-hidden="true" />
      </div>

      {/* 2. Polaroid */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Polaroid photo: ${copy.photoCaption}`}
        className="desk-item desk-polaroid"
        style={itemStyle("polaroid")}
        onPointerDown={handlePointerDown("polaroid")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="desk-polaroid__photo">
          <img
            src={profilePhoto}
            alt={profile.name}
            draggable={false}
          />
        </div>
        <span className="desk-polaroid__caption">{copy.photoCaption}</span>
      </div>

      {/* 3. Business Card */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Business card for ${profile.name}. Click to copy ${profile.links.email}`}
        className="desk-item desk-card"
        style={itemStyle("card")}
        onPointerDown={handlePointerDown("card")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={guardButtonClick(copyEmail)}
        onKeyDown={handleKeyActivate(copyEmail)}
      >
        <img
          src={sigs.white}
          alt={profile.name}
          className="desk-card__sig"
          draggable={false}
        />
        <span className="desk-card__role">{profile.role}</span>
        <span className="desk-card__email">
          {copied ? "Email copied ✓" : profile.links.email}
        </span>
      </div>

      {/* 4. LinkedIn Stamp (Real Anchor for Unblockable New-Tab Navigation) */}
      <a
        href={profile.links.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        aria-label="Open LinkedIn profile in a new tab"
        className="desk-item desk-stamp"
        style={itemStyle("linkedin")}
        onPointerDown={handlePointerDown("linkedin")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={guardLinkClick}
      >
        <div className="desk-stamp__inner">
          <strong className="desk-stamp__in">in</strong>
          <span>LinkedIn</span>
        </div>
      </a>

      {/* 5. GitHub Sticker (Real Anchor for Unblockable New-Tab Navigation) */}
      <a
        href={profile.links.github}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        aria-label="Open GitHub profile in a new tab"
        className="desk-item desk-sticker"
        style={itemStyle("github")}
        onPointerDown={handlePointerDown("github")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={guardLinkClick}
      >
        <svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true">
          <path
            fill="#0d1117"
            d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
          />
        </svg>
        <span>GitHub</span>
      </a>

      {/* 6. Yellow Sticky Note */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Sticky note: ${copy.deskNote}`}
        className="desk-item desk-sticky"
        style={itemStyle("sticky")}
        onPointerDown={handlePointerDown("sticky")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <p className="desk-sticky__note">{copy.deskNote}</p>
      </div>
    </div>
  );
}
