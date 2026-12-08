import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  about,
  bookCovers,
  caseStudies,
  copy,
  experience,
  journey,
  metrics,
  moreRepos,
  profile,
  projects,
  site,
  skills,
  type BookKey,
} from "../data";
import {
  city,
  githubHandle,
  linkedinHandle,
  profilePhoto,
  resumeFilename,
} from "../derived";
import { getSignatures } from "../signature";

interface ResumeBookProps {
  open: boolean;
  bookId: BookKey;
  onClose: () => void;
}

interface FaceSpec {
  kind: "cover" | "page" | "endpaper" | "back";
  header?: string;
  content: ReactNode;
}

function shadeHex(hex: string, pct: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (pct >= 0) {
    r = Math.round(r + (255 - r) * pct);
    g = Math.round(g + (255 - g) * pct);
    b = Math.round(b + (255 - b) * pct);
  } else {
    const f = 1 + pct;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }
  return `rgb(${Math.max(0, Math.min(255, r))},${Math.max(0, Math.min(255, g))},${Math.max(0, Math.min(255, b))})`;
}

function buildFacesForBook(bookId: BookKey): FaceSpec[] {
  const sigs = getSignatures();
  const coverInfo = bookCovers[bookId];

  const coverStyle = {
    background: `radial-gradient(circle at 38% 30%, ${shadeHex(coverInfo.color, 0.18)}, ${shadeHex(coverInfo.color, -0.45)})`,
  };

  const makeCover = (isResume: boolean): FaceSpec => ({
    kind: "cover",
    content: (
      <div className="face__cover-bg" style={coverStyle}>
        <div className="face__cover-frame">
          <span
            className="face__cover-eyebrow"
            style={
              isResume
                ? { fontFamily: '"Times New Roman", Times, serif', fontWeight: 700 }
                : undefined
            }
          >
            {isResume ? `Resume · ${copy.year}` : "C H A P T E R"}
          </span>
          <img
            src={sigs.gold}
            alt={profile.name}
            className="face__cover-sig"
            draggable={false}
          />
          <h3 className="face__cover-title">
            {isResume ? profile.name : coverInfo.title}
          </h3>
          <p className="face__cover-sub">
            {isResume ? profile.role : coverInfo.sub}
          </p>
          {isResume && (
            <p className="face__cover-stack">
              {profile.stack.join(" · ")}
            </p>
          )}
          <span className="face__cover-cta">Click or swipe to open →</span>
        </div>
      </div>
    ),
  });

  const makeBackCover = (): FaceSpec => ({
    kind: "back",
    content: (
      <div className="face__cover-bg" style={coverStyle}>
        <div className="face__cover-frame face__cover-frame--back">
          <img
            src={sigs.gold}
            alt=""
            className="face__cover-sig face__cover-sig--sm"
            draggable={false}
          />
          <p className="face__back-url">
            {site.url.replace(/^https?:\/\//, "")}
          </p>
          <span className="face__cover-eyebrow">
            {profile.name} · {copy.year}
          </span>
        </div>
      </div>
    ),
  });

  const aboutPage: FaceSpec = {
    kind: "page",
    header: "About",
    content: (
      <div className="bpage">
        <div className="bpage__profile">
          <img
            src={profilePhoto}
            alt={profile.name}
            className="bpage__avatar"
          />
          <div>
            <h4 className="bpage__h">Hi, I'm {profile.first}.</h4>
            <p className="bpage__meta">
              {city} · {copy.status}
            </p>
          </div>
        </div>
        {about.paragraphs.map((p, i) => (
          <p key={i} className="bpage__p">
            {p}
          </p>
        ))}
      </div>
    ),
  };

  const valuesPage: FaceSpec = {
    kind: "page",
    header: "How I work",
    content: (
      <div className="bpage">
        <h4 className="bpage__h">Principles & habits</h4>
        <ul className="bpage__list bpage__list--spaced">
          {about.values.map((v, i) => (
            <li key={i}>
              <strong>0{i + 1}.</strong> {v}
            </li>
          ))}
        </ul>
        {about.award && (
          <div className="bpage__award">🏆 {about.award}</div>
        )}
      </div>
    ),
  };

  const impactPage: FaceSpec = {
    kind: "page",
    header: "Impact",
    content: (
      <div className="bpage">
        <div className="bpage__tiles">
          {metrics.map((m, i) => (
            <div key={i} className="bpage__tile">
              <strong>{m.value}</strong>
              <span>{m.label}</span>
            </div>
          ))}
        </div>
        <div className="bpage__mini-list">
          {caseStudies.map((cs) => (
            <div key={cs.id} className="bpage__mini-row">
              <strong>{cs.title.split("—")[0].trim()}:</strong>{" "}
              <span>{cs.summary}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  };

  const skillsPage: FaceSpec = {
    kind: "page",
    header: "Skills",
    content: (
      <div className="bpage">
        <div className="bpage__groups">
          {skills.map((g) => (
            <div key={g.group} className="bpage__group">
              <h5>{g.group}</h5>
              <p>{g.items.join(" · ")}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  };

  const contactPage: FaceSpec = {
    kind: "page",
    header: "Contact",
    content: (
      <div className="bpage">
        <h4 className="bpage__h">Let's build something intelligent.</h4>
        {copy.contactIntro && <p className="bpage__p">{copy.contactIntro}</p>}
        <div className="bpage__links">
          <a
            href={`mailto:${profile.links.email}`}
            onClick={(e) => e.stopPropagation()}
          >
            <span>Email</span>
            <strong>{profile.links.email}</strong>
          </a>
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            <span>LinkedIn</span>
            <strong>{linkedinHandle}</strong>
          </a>
          <a
            href={profile.links.github}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            <span>GitHub</span>
            <strong>{githubHandle}</strong>
          </a>
          <div className="bpage__based">
            <span>Based in</span>
            <strong>{profile.location}</strong>
          </div>
        </div>
        <a
          href={profile.links.resume}
          download={resumeFilename}
          className="bpage__dl"
          onClick={(e) => e.stopPropagation()}
        >
          Download the PDF ↓
        </a>
      </div>
    ),
  };

  const innerPages: FaceSpec[] = [];

  if (bookId === "resume") {
    const mainJob = experience[0];
    const restEdu = experience.slice(1);
    innerPages.push(
      aboutPage,
      {
        kind: "page",
        header: "Experience",
        content: (
          <div className="bpage">
            {mainJob && (
              <>
                <h4 className="bpage__h">{mainJob.role}</h4>
                <p className="bpage__meta">
                  {mainJob.company} · {mainJob.period}
                </p>
                <ul className="bpage__list">
                  {mainJob.points.slice(0, 5).map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ),
      },
      impactPage,
      skillsPage,
      {
        kind: "page",
        header: "Education & Awards",
        content: (
          <div className="bpage">
            {restEdu.map((ed, i) => (
              <div key={i} className="bpage__edu">
                <h4>{ed.role}</h4>
                <p className="bpage__meta">
                  {ed.company} · {ed.period}
                </p>
                {ed.points[0] && <p className="bpage__p">{ed.points[0]}</p>}
              </div>
            ))}
            {about.award && (
              <div className="bpage__award">🏆 {about.award}</div>
            )}
          </div>
        ),
      },
      contactPage
    );
  } else if (bookId === "about") {
    innerPages.push(aboutPage, valuesPage);
  } else if (bookId === "work") {
    caseStudies.forEach((cs) => {
      innerPages.push({
        kind: "page",
        header: cs.tag,
        content: (
          <div className="bpage">
            <h4 className="bpage__h">{cs.title}</h4>
            <p className="bpage__p">{cs.problem}</p>
            <ul className="bpage__list">
              {cs.approach.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
            <div className="bpage__tiles bpage__tiles--row">
              {cs.result.map((r, idx) => (
                <div key={idx} className="bpage__tile">
                  <strong>{r.value}</strong>
                  <span>{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      });
    });
  } else if (bookId === "projects") {
    projects.forEach((pr) => {
      innerPages.push({
        kind: "page",
        header: pr.tag,
        content: (
          <div className="bpage">
            <h4 className="bpage__h">{pr.title}</h4>
            <p className="bpage__p">{pr.description}</p>
            <div className="bpage__chips">
              {pr.stack.map((s) => (
                <span key={s} className="bpage__chip">
                  {s}
                </span>
              ))}
            </div>
            <a
              href={pr.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="bpage__dl"
              onClick={(e) => e.stopPropagation()}
            >
              Source on GitHub ↗
            </a>
          </div>
        ),
      });
    });
    innerPages.push({
      kind: "page",
      header: "More on GitHub",
      content: (
        <div className="bpage">
          <h4 className="bpage__h">{copy.projects.moreTitle}</h4>
          <div className="bpage__groups">
            {moreRepos.map((mr) => (
              <div key={mr.name} className="bpage__group">
                <h5>{mr.name}</h5>
                <p>{mr.note}</p>
              </div>
            ))}
          </div>
          <a
            href={profile.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="bpage__dl"
            onClick={(e) => e.stopPropagation()}
          >
            @{githubHandle} on GitHub ↗
          </a>
        </div>
      ),
    });
  } else if (bookId === "journey") {
    const firstHalf = journey.slice(0, 4);
    const secondHalf = journey.slice(4, 8);
    [firstHalf, secondHalf].forEach((chunk, ci) => {
      innerPages.push({
        kind: "page",
        header: ci === 0 ? "Milestones I" : "Milestones II",
        content: (
          <div className="bpage">
            <div className="bpage__timeline">
              {chunk.map((m, idx) => (
                <div key={idx} className="bpage__mile">
                  <span className="bpage__mile-yr">{m.year}</span>
                  <div>
                    <strong>{m.title}</strong>
                    <em>{m.place}</em>
                    <p>{m.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ),
      });
    });
  } else if (bookId === "skills") {
    innerPages.push(skillsPage, impactPage);
  } else if (bookId === "contact") {
    innerPages.push(contactPage);
  }

  const allFaces: FaceSpec[] = [makeCover(bookId === "resume"), ...innerPages];

  // Ensure total face count (including back cover) is even so back cover sits on the back of the last sheet!
  if ((allFaces.length + 1) % 2 !== 0) {
    allFaces.push({
      kind: "endpaper",
      header: "Note",
      content: (
        <div className="bpage bpage--endpaper">
          <p className="bpage__thanks">Thanks for reading</p>
          <img
            src={sigs.ink}
            alt={profile.name}
            className="bpage__ink-sig"
            draggable={false}
          />
        </div>
      ),
    });
  }

  allFaces.push(makeBackCover());
  return allFaces;
}

export function ResumeBook({ open, bookId, onClose }: ResumeBookProps) {
  const [singlePage, setSinglePage] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 760 : false
  );
  const [sheetIdx, setSheetIdx] = useState(0);
  const [turningSheet, setTurningSheet] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const [closingAnim, setClosingAnim] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const swipeStartX = useRef<number | null>(null);
  const turnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const update = () => setSinglePage(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const faces = useMemo(() => buildFacesForBook(bookId), [bookId]);

  // Spread mode: pairs of faces per sheet. Single-page mode: 1 face per card.
  const totalUnits = singlePage ? faces.length : faces.length / 2;

  // Open choreography: rise in (1s), swing cover open after 750ms
  useEffect(() => {
    if (!open) {
      setEntered(false);
      setClosingAnim(false);
      setSheetIdx(0);
      setTurningSheet(null);
      document.documentElement.classList.remove("no-scroll");
      return;
    }

    document.documentElement.classList.add("no-scroll");
    setClosingAnim(false);
    setSheetIdx(0);
    const raf = requestAnimationFrame(() => setEntered(true));
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 80);

    // Swing cover open automatically after 750ms
    const swingTimer = window.setTimeout(() => {
      setTurningSheet(0);
      setSheetIdx(1);
      turnTimerRef.current = window.setTimeout(() => {
        setTurningSheet(null);
      }, 1050);
    }, 750);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(focusTimer);
      clearTimeout(swingTimer);
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
      document.documentElement.classList.remove("no-scroll");
    };
  }, [open, bookId]);

  const goStep = (delta: number) => {
    if (closingAnim) return;
    setSheetIdx((prev) => {
      const maxIdx = singlePage ? faces.length - 1 : totalUnits;
      const next = Math.max(0, Math.min(maxIdx, prev + delta));
      if (next !== prev && !singlePage) {
        const turning = delta > 0 ? prev : next;
        setTurningSheet(turning);
        if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
        turnTimerRef.current = window.setTimeout(() => {
          setTurningSheet(null);
        }, 1050);
      }
      return next;
    });
  };

  const triggerClose = () => {
    if (closingAnim) return;
    setClosingAnim(true);
    if (!singlePage && sheetIdx > 0) {
      setSheetIdx(0);
      window.setTimeout(() => {
        setEntered(false);
      }, 520);
      window.setTimeout(() => {
        onClose();
      }, 900);
    } else {
      setEntered(false);
      window.setTimeout(() => {
        onClose();
      }, 380);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        triggerClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goStep(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goStep(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, closingAnim, singlePage, sheetIdx, totalUnits]);

  if (!open) return null;

  const maxIndex = singlePage ? faces.length - 1 : totalUnits;

  const pageLabel = (() => {
    if (singlePage) {
      if (sheetIdx === 0) return "Cover";
      if (sheetIdx === faces.length - 1) return "Back cover";
      return `Page ${sheetIdx + 1} of ${faces.length}`;
    }
    if (sheetIdx === 0) return "Cover";
    if (sheetIdx === totalUnits) return "Back cover";
    const leftNum = sheetIdx * 2;
    const rightNum = sheetIdx * 2 + 1;
    return `Pages ${leftNum}–${rightNum}`;
  })();

  // Sideways centering offset in 2-page spread mode: -25% closed front, 0 mid-book, +25% closed back
  const spreadShift = singlePage
    ? "0%"
    : sheetIdx === 0
      ? "-25%"
      : sheetIdx === totalUnits
        ? "25%"
        : "0%";

  const handleBookClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX >= rect.width / 2) {
      goStep(1);
    } else {
      goStep(-1);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) >= 40) {
      e.stopPropagation();
      if (dx < 0) goStep(1);
      else goStep(-1);
    }
  };

  const sheetsCount = faces.length / 2;

  return (
    <div
      className={`book-modal ${entered ? "is-open" : ""} ${closingAnim ? "is-closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${bookCovers[bookId].title} book reader`}
    >
      {/* Separate backdrop layer — never fade the 3D book itself */}
      <div className="book-modal__backdrop" onClick={triggerClose} />

      <div className="book-modal__stage">
        {!singlePage ? (
          <div
            className="book3d"
            style={{
              transform: entered
                ? `translateX(${spreadShift}) rotateX(0deg) scale(1)`
                : `translateX(-25%) rotateX(45deg) scale(0.7)`,
            }}
            onClick={handleBookClick}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            {Array.from({ length: sheetsCount }).map((_, si) => {
              const frontFace = faces[si * 2];
              const backFace = faces[si * 2 + 1];
              const flipped = si < sheetIdx;
              const isTurning = turningSheet === si;
              const zOrder = isTurning
                ? 200
                : flipped
                  ? 10 + si
                  : 10 + (sheetsCount - si);

              return (
                <div
                  key={si}
                  className={`book3d__sheet ${flipped ? "is-flipped" : ""} ${isTurning ? "is-turning" : ""}`}
                  style={{ zIndex: zOrder }}
                >
                  {/* Front face (right side when unflipped) */}
                  <div
                    className={`book3d__face book3d__face--front ${
                      frontFace.kind === "cover" ? "face--cover" : "face--paper"
                    }`}
                  >
                    {frontFace.kind === "cover" ? (
                      frontFace.content
                    ) : (
                      <div className="paper-layout paper-layout--right">
                        <header className="paper-layout__head">
                          <span>{frontFace.header}</span>
                          <span>{si * 2 + 1}</span>
                        </header>
                        <div className="paper-layout__body">
                          {frontFace.content}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Back face (left side when flipped) */}
                  <div
                    className={`book3d__face book3d__face--back ${
                      backFace.kind === "back" ? "face--cover" : "face--paper"
                    }`}
                  >
                    {backFace.kind === "back" ? (
                      backFace.content
                    ) : (
                      <div className="paper-layout paper-layout--left">
                        <header className="paper-layout__head">
                          <span>{si * 2 + 2}</span>
                          <span>{backFace.header}</span>
                        </header>
                        <div className="paper-layout__body">
                          {backFace.content}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="book-single"
            style={{
              transform: entered
                ? "rotateX(0deg) scale(1)"
                : "rotateX(30deg) scale(0.8)",
            }}
            onClick={handleBookClick}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            {(() => {
              const cur = faces[sheetIdx];
              if (cur.kind === "cover" || cur.kind === "back") {
                return <div className="book-single__card face--cover">{cur.content}</div>;
              }
              return (
                <div className="book-single__card face--paper">
                  <div className="paper-layout">
                    <header className="paper-layout__head">
                      <span>{cur.header}</span>
                      <span>{sheetIdx + 1}</span>
                    </header>
                    <div className="paper-layout__body">{cur.content}</div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <div className="book-modal__controls">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => goStep(-1)}
            disabled={sheetIdx <= 0}
            aria-label="Previous page"
          >
            ←
          </button>
          <span className="book-modal__label">{pageLabel}</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => goStep(1)}
            disabled={sheetIdx >= maxIndex}
            aria-label="Next page"
          >
            →
          </button>
          <a
            href={profile.links.resume}
            download={resumeFilename}
            className="btn btn--ghost btn--sm"
          >
            PDF ↓
          </a>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--sm"
            onClick={triggerClose}
          >
            Close ✕
          </button>
        </div>
      </div>
    </div>
  );
}
