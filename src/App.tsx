import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useProgress } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  caseStudies,
  copy,
  metrics,
  moreRepos,
  profile,
  projects,
  skills,
  type BookKey,
} from "./data";
import { githubHandle, linkedinHandle, resumeFilename, resumePreview } from "./derived";
import { getSignatures } from "./signature";
import { DeskScene } from "./scene/DeskScene";
import { PullCord } from "./components/PullCord";
import { ResumeBook } from "./components/ResumeBook";
import { Roadmap } from "./components/Roadmap";
import { ContactDesk } from "./components/ContactDesk";
import { PortfolioChat } from "./components/PortfolioChat";

gsap.registerPlugin(ScrollTrigger);

function useMedia(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : false
  );

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = () => setMatches(mql.matches);
    handler();
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);

  return matches;
}

function useClock(tz: string): string {
  const formatNow = useCallback(() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: tz,
      }).format(new Date());
    } catch {
      const d = new Date();
      return `${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes()
      ).padStart(2, "0")}`;
    }
  }, [tz]);

  const [time, setTime] = useState<string>(formatNow);

  useEffect(() => {
    setTime(formatNow());
    const id = window.setInterval(() => setTime(formatNow()), 20000);
    return () => clearInterval(id);
  }, [formatNow]);

  return time;
}

function rollDigits(el: HTMLElement) {
  const finalStr = el.dataset.finalValue || el.textContent || "";
  el.dataset.finalValue = finalStr;
  const chars = Array.from(finalStr);
  const digitIndices = chars
    .map((ch, idx) => (/\d/.test(ch) ? idx : -1))
    .filter((idx) => idx >= 0);

  if (digitIndices.length === 0) return;

  const state = { t: 0 };
  gsap.to(state, {
    t: 1,
    duration: 1.2,
    ease: "power2.out",
    onUpdate: () => {
      const settledCount = Math.floor(state.t * (digitIndices.length + 0.01));
      const next = [...chars];
      digitIndices.forEach((charIdx, orderIdx) => {
        if (orderIdx >= settledCount && state.t < 0.995) {
          next[charIdx] = String(Math.floor(Math.random() * 10));
        }
      });
      el.textContent = next.join("");
    },
    onComplete: () => {
      el.textContent = finalStr;
    },
  });
}

function ScrollHeading({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  return (
    <h2 className={`scroll-heading ${className}`} aria-label={text}>
      {words.map((w, idx) => (
        <span key={idx} className="scroll-heading__word" aria-hidden="true">
          {w}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </h2>
  );
}

function ChatMockup() {
  return (
    <div className="chat-mock" aria-hidden="true">
      <div className="chat-mock__bar">
        <span className="chat-mock__channel"># team-chat</span>
        <span className="chat-mock__online">
          <i /> 4 online
        </span>
      </div>
      <div className="chat-mock__body">
        <div className="chat-mock__msg" style={{ animationDelay: "0.1s" }}>
          <span className="chat-mock__who">@ananya</span>
          <p>Looking for a sci-fi thriller tonight—not too slow.</p>
        </div>
        <div
          className="chat-mock__msg chat-mock__msg--ai"
          style={{ animationDelay: "0.35s" }}
        >
          <span className="chat-mock__who">CineAI · Hybrid Engine</span>
          <p>
            Matched <strong>Coherence</strong> &amp; <strong>Source Code</strong>{" "}
            (94.7% hybrid score · 42ms).
          </p>
        </div>
        <div className="chat-mock__msg" style={{ animationDelay: "0.6s" }}>
          <span className="chat-mock__who">@rohan</span>
          <p>Added to watchlist! Live SVD retrain triggered ✓</p>
        </div>
        <div className="chat-mock__typing" style={{ animationDelay: "0.85s" }}>
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}

function dispatchSyntheticKey(code: string, type: "keydown" | "keyup") {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code,
      key:
        code === "Space"
          ? " "
          : code === "ArrowLeft"
            ? "ArrowLeft"
            : "ArrowRight",
      bubbles: true,
    })
  );
}

const NAV_ITEMS: { id: string; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "work", label: "Work" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Journey" },
  { id: "contact", label: "Contact" },
];

export default function App() {
  const compact = useMedia("(max-width: 820px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const timeStr = useClock(profile.timezone);
  const sigs = useMemo(() => getSignatures(), []);

  // Global state per section 5
  const [sceneOn, setSceneOn] = useState(true);
  const [active, setActive] = useState("home");
  const [lampOn, setLampOn] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookId, setBookId] = useState<BookKey>("resume");
  const [pulled, setPulled] = useState<BookKey | null>(null);
  const [gameActive, setGameActive] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [nearScreen, setNearScreen] = useState(false);
  const [resumeScreen, setResumeScreen] = useState(false);
  const [expandedCases, setExpandedCases] = useState<Record<string, boolean>>(
    {}
  );
  const [irisFx, setIrisFx] = useState<"none" | "pull" | "navigate">("none");
  const irisTimerRef = useRef<number | null>(null);

  const triggerIrisFx = useCallback((mode: "pull" | "navigate", ms = 820) => {
    if (irisTimerRef.current) clearTimeout(irisTimerRef.current);
    setIrisFx("none");
    requestAnimationFrame(() => {
      setIrisFx(mode);
      irisTimerRef.current = window.setTimeout(() => {
        setIrisFx("none");
      }, ms);
    });
  }, []);

  // Loading veil state
  const { active: assetsLoading, progress: loadPct } = useProgress();
  const [sceneReady, setSceneReady] = useState(false);
  const [minWaitDone, setMinWaitDone] = useState(false);
  const [veilHidden, setVeilHidden] = useState(false);
  const [veilRemoved, setVeilRemoved] = useState(false);

  // Dock highlight + travel state
  const [travelling, setTravelling] = useState(false);
  const dockLinksRef = useRef<HTMLDivElement>(null);
  const dockPillRef = useRef<HTMLSpanElement>(null);

  // Refs
  const progressRef = useRef(0);
  const lockAtRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lampOnRef = useRef(lampOn);
  lampOnRef.current = lampOn;

  const heroRef = useRef<HTMLElement>(null);
  const projectsSecRef = useRef<HTMLElement>(null);
  const projectsTrackRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const pullTimerRef = useRef<number | null>(null);

  // Loading veil timing: >= 2.4s + assets loaded + sceneReady, or 9s timeout
  useEffect(() => {
    const tMin = window.setTimeout(() => setMinWaitDone(true), 2400);
    const tMax = window.setTimeout(() => {
      setVeilHidden(true);
    }, 9000);
    return () => {
      clearTimeout(tMin);
      clearTimeout(tMax);
    };
  }, []);

  useEffect(() => {
    if (minWaitDone && sceneReady && !assetsLoading) {
      setVeilHidden(true);
    }
  }, [minWaitDone, sceneReady, assetsLoading]);

  useEffect(() => {
    if (!veilHidden) return;
    const t = window.setTimeout(() => setVeilRemoved(true), 850);
    return () => clearTimeout(t);
  }, [veilHidden]);

  // Pointer follower for 3D hover tooltip
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (tooltipRef.current) {
        tooltipRef.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 18}px, 0)`;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Computer-off scroll lock tracking
  useEffect(() => {
    if (!lampOn) {
      lockAtRef.current = Math.max(0.3, progressRef.current);
    } else {
      lockAtRef.current = null;
    }
  }, [lampOn]);

  // Lenis smooth scroll setup
  useEffect(() => {
    if (reduced) {
      lenisRef.current = null;
      return;
    }
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  // Stop Lenis while book, menu, game or résumé-screen is open
  useEffect(() => {
    const lenis = lenisRef.current;
    const modalBlocking = bookOpen || menuOpen || gameActive || resumeScreen;
    if (lenis) {
      if (modalBlocking) lenis.stop();
      else lenis.start();
    }
  }, [bookOpen, menuOpen, gameActive, resumeScreen]);

  // Hero visibility observer to pause R3F frameloop when scrolled past
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setSceneOn(entry.isIntersecting);
        });
      },
      { rootMargin: "120px 0px 120px 0px" }
    );
    io.observe(heroEl);
    return () => io.disconnect();
  }, []);

  // Active nav IntersectionObserver (rootMargin: -45% 0 -50% 0)
  useEffect(() => {
    const ids = ["home", "work", "projects", "experience", "contact"];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // Glide the dock highlight to the active pill instead of snapping it
  useEffect(() => {
    const links = dockLinksRef.current;
    const pill = dockPillRef.current;
    if (!links || !pill) return;

    const place = () => {
      const activeBtn = links.querySelector<HTMLButtonElement>(".dock__btn.is-active");
      if (!activeBtn) {
        pill.style.opacity = "0";
        return;
      }
      pill.style.opacity = "1";
      pill.style.width = `${activeBtn.offsetWidth}px`;
      pill.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    };

    place();
    const ro = new ResizeObserver(place);
    ro.observe(links);
    return () => ro.disconnect();
  }, [active]);

  // Pointer-driven 3D tilt + glare on project cards (desktop only)
  useEffect(() => {
    if (reduced || compact) return;
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".proj-card"));
    const cleanups: Array<() => void> = [];

    cards.forEach((card) => {
      const onMove = (e: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--hx", `${(px * 9).toFixed(2)}deg`);
        card.style.setProperty("--hy", `${(-py * 9).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
        card.classList.add("is-tilting");
      };
      const onLeave = () => {
        card.style.setProperty("--hx", "0deg");
        card.style.setProperty("--hy", "0deg");
        card.classList.remove("is-tilting");
      };

      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
      });
    });

    return () => cleanups.forEach((off) => off());
  }, [compact, reduced]);

  // Hero ScrollTrigger + all page GSAP scrubbed animations
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const ctx = gsap.context(() => {
      // Hero progress trigger (always runs even in reduced motion so camera/hero-p work)
      ScrollTrigger.create({
        trigger: heroEl,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          let p = self.progress;

          // Scroll lock when computer/lamp is off
          if (!lampOnRef.current && lockAtRef.current !== null && p > lockAtRef.current) {
            const heroTop = heroEl.offsetTop;
            const scrollable = heroEl.offsetHeight - window.innerHeight;
            const targetScrollY = heroTop + lockAtRef.current * scrollable;
            if (lenisRef.current) {
              lenisRef.current.scrollTo(targetScrollY, { immediate: true });
            } else {
              window.scrollTo(0, targetScrollY);
            }
            p = lockAtRef.current;
          }

          progressRef.current = p;
          document.documentElement.style.setProperty("--hero-p", p.toFixed(3));
          setNearScreen(p >= 0.3 && p <= 0.97);
        },
      });

      if (reduced) {
        // Reveal pipeline nodes immediately in reduced motion
        document
          .querySelectorAll(".pipeline__node, .pipeline__link")
          .forEach((el) => el.classList.add("is-lit"));
        return;
      }

      // 1. ScrollHeading word-by-word reveal
      gsap.utils.toArray<HTMLElement>(".scroll-heading").forEach((heading) => {
        const words = heading.querySelectorAll(".scroll-heading__word");
        gsap.fromTo(
          words,
          { opacity: 0.12, y: 18, rotateX: -40 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: heading,
              start: "top 88%",
              end: "top 40%",
              scrub: 0.6,
            },
          }
        );
      });

      // 2. .fade-up elements
      gsap.utils.toArray<HTMLElement>(".fade-up").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              end: "top 62%",
              scrub: 0.6,
            },
          }
        );
      });

      // 3. Metrics rise + digit roll
      const metricCells = gsap.utils.toArray<HTMLElement>(".metrics__cell");
      if (metricCells.length) {
        gsap.fromTo(
          metricCells,
          { opacity: 0, y: 60 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.12,
            ease: "none",
            scrollTrigger: {
              trigger: ".metrics",
              start: "top 95%",
              end: "top 55%",
              scrub: 0.6,
            },
          }
        );

        ScrollTrigger.create({
          trigger: ".metrics",
          start: "top 85%",
          once: true,
          onEnter: () => {
            document
              .querySelectorAll<HTMLElement>(".metrics__value")
              .forEach(rollDigits);
          },
        });
      }

      // 4. Case cards entrance, desktop stack dim, pipeline node lighting, result digit roll
      const cards = gsap.utils.toArray<HTMLElement>(".case-card");
      cards.forEach((card, idx) => {
        gsap.fromTo(
          card,
          { y: 120, rotateX: 12 },
          {
            y: 0,
            rotateX: 0,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top 100%",
              end: "top 45%",
              scrub: 0.8,
            },
          }
        );

        if (!compact && idx < cards.length - 1) {
          const nextCard = cards[idx + 1];
          gsap.to(card, {
            scale: 0.92,
            filter: "brightness(0.45) blur(1px)",
            ease: "none",
            scrollTrigger: {
              trigger: nextCard,
              start: "top 90%",
              end: "top 25%",
              scrub: 0.6,
            },
          });
        }

        const nodes = Array.from(
          card.querySelectorAll<HTMLElement>(".pipeline__node")
        );
        const links = Array.from(
          card.querySelectorAll<HTMLElement>(".pipeline__link")
        );
        ScrollTrigger.create({
          trigger: card,
          start: "top 80%",
          end: "top 25%",
          scrub: 0.5,
          onUpdate: (self) => {
            const litCount = Math.round(self.progress * nodes.length);
            nodes.forEach((n, ni) => {
              n.classList.toggle("is-lit", ni < litCount);
            });
            links.forEach((l, li) => {
              l.classList.toggle("is-lit", li + 1 < litCount);
            });
          },
        });

        ScrollTrigger.create({
          trigger: card,
          start: "top 85%",
          once: true,
          onEnter: () => {
            card
              .querySelectorAll<HTMLElement>(".case-card__res-val")
              .forEach(rollDigits);
          },
        });
      });

      // 5. Projects horizontal pin on desktop (>820px) vs vertical fade on compact
      const projSec = projectsSecRef.current;
      const projTrack = projectsTrackRef.current;
      if (projSec && projTrack) {
        if (!compact) {
          const getDist = () =>
            Math.max(0, projTrack.scrollWidth - window.innerWidth + 80);

          const horizTween = gsap.to(projTrack, {
            x: () => -getDist(),
            ease: "none",
            scrollTrigger: {
              trigger: projSec,
              start: "top top",
              end: () => `+=${getDist()}`,
              pin: true,
              scrub: 0.8,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          // 3D depth: cards rotate and sink as they travel away from centre
          const projCards = gsap.utils.toArray<HTMLElement>(".proj-card");
          const applyDepth = () => {
            const vc = window.innerWidth / 2;
            const span = Math.max(320, window.innerWidth * 0.62);
            projCards.forEach((card) => {
              const rect = card.getBoundingClientRect();
              const centre = rect.left + rect.width / 2;
              const d = Math.max(-1, Math.min(1, (centre - vc) / span));
              card.style.setProperty("--ry", `${(-d * 11).toFixed(2)}deg`);
              card.style.setProperty("--sc", `${(1 - Math.abs(d) * 0.07).toFixed(3)}`);
              card.style.setProperty("--tz", `${(-Math.abs(d) * 70).toFixed(1)}px`);
              card.style.setProperty("--dim", `${(Math.abs(d) * 0.45).toFixed(3)}`);
            });
          };
          applyDepth();
          ScrollTrigger.create({
            trigger: projSec,
            start: "top top",
            end: () => `+=${getDist()}`,
            scrub: 0.8,
            onUpdate: applyDepth,
            onRefresh: applyDepth,
          });

          void horizTween;
        } else {
          gsap.utils.toArray<HTMLElement>(".proj-card").forEach((card) => {
            gsap.fromTo(
              card,
              { opacity: 0, y: 44 },
              {
                opacity: 1,
                y: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top 92%",
                  end: "top 62%",
                  scrub: 0.6,
                },
              }
            );
          });
        }
      }

      // 6. Skills scattered fly-in
      const skillChips = gsap.utils.toArray<HTMLElement>(".skills__chip");
      if (skillChips.length) {
        // Smaller scatter radius on narrow screens keeps the scrub inside the viewport
        const scatter = compact
          ? { x: 46, y: 34 }
          : { x: 140, y: 90 };
        skillChips.forEach((chip, i) => {
          const ang = ((i * 137.5) % 360) * (Math.PI / 180);
          const dx = Math.cos(ang) * scatter.x;
          const dy = Math.sin(ang) * scatter.y;
          const rot = ((i % 2 === 0 ? 1 : -1) * (10 + (i % 16)));
          gsap.fromTo(
            chip,
            { x: dx, y: dy, rotation: rot, opacity: 0 },
            {
              x: 0,
              y: 0,
              rotation: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: ".skills",
                start: "top 90%",
                end: "top 42%",
                scrub: 0.7,
              },
            }
          );
        });
      }

      // 7. Contact desk tilt + falling items
      const deskSurf = document.querySelector<HTMLElement>(".contact-desk");
      if (deskSurf) {
        gsap.fromTo(
          deskSurf,
          { rotateX: 35, y: 80 },
          {
            rotateX: 0,
            y: 0,
            ease: "none",
            scrollTrigger: {
              trigger: "#contact",
              start: "top 88%",
              end: "top 38%",
              scrub: 0.8,
            },
          }
        );

        gsap.utils.toArray<HTMLElement>(".desk-item").forEach((item, i) => {
          const rotOff = (i % 2 === 0 ? 1 : -1) * (20 + 6 * i);
          gsap.fromTo(
            item,
            { y: -260 - i * 40, rotation: `+=${rotOff}`, opacity: 0 },
            {
              y: 0,
              rotation: `-=${rotOff}`,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: "#contact",
                start: "top 85%",
                end: "top 35%",
                scrub: 0.8,
              },
            }
          );
        });
      }

      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);

    return () => {
      window.removeEventListener("load", onLoad);
      ctx.revert();
    };
  }, [compact, reduced]);

  // Actions per Section 5
  const handleCordPull = useCallback(() => {
    triggerIrisFx("pull", 780);
    setMenuOpen((prev) => {
      const next = !prev;
      setLampOn(!next);
      if (next) {
        setGameActive(false);
        setResumeScreen(false);
      }
      return next;
    });
  }, [triggerIrisFx]);

  const handleToggleLamp3D = useCallback(() => {
    setGameActive(false);
    setResumeScreen(false);
    setLampOn((prev) => {
      const next = !prev;
      if (next) setMenuOpen(false);
      return next;
    });
  }, []);

  const handlePowerOn = useCallback(() => {
    setLampOn(true);
    setMenuOpen(false);
  }, []);

  const go = useCallback(
    (id: string, fromMenu = false) => {
      if (fromMenu && !reduced) {
        triggerIrisFx("navigate", 920);
      }
      setMenuOpen(false);
      setGameActive(false);
      setResumeScreen(false);
      setLampOn(true);

      window.setTimeout(
        () => {
          const el = document.getElementById(id);
          if (!el) return;
          const lenis = lenisRef.current;
          if (lenis) {
            lenis.start();
            // Distance-aware glide: short hops stay gentle, long journeys
            // finish quickly instead of scrubbing 1.6s through every pinned
            // section (that long drag is what felt laggy).
            const target = el.getBoundingClientRect().top + window.scrollY;
            const viewports = Math.abs(target - window.scrollY) / Math.max(1, window.innerHeight);
            const duration = reduced ? 0 : Math.min(1.15, 0.4 + viewports * 0.075);
            setTravelling(true);
            lenis.scrollTo(el, {
              duration,
              lock: false,
              easing: (t: number) => 1 - (1 - t) ** 3,
              onComplete: () => setTravelling(false),
            });
            window.setTimeout(() => setTravelling(false), duration * 1000 + 400);
          } else {
            el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
          }
        },
        fromMenu && !reduced ? 210 : 50
      );
    },
    [reduced, triggerIrisFx]
  );

  const handlePullBook = useCallback((section: BookKey) => {
    if (pullTimerRef.current) clearTimeout(pullTimerRef.current);
    setGameActive(false);
    setResumeScreen(false);
    setPulled(section);
    setBookId(section);
    pullTimerRef.current = window.setTimeout(() => {
      setBookOpen(true);
    }, 980);
  }, []);

  const handleCloseBook = useCallback(() => {
    if (pullTimerRef.current) clearTimeout(pullTimerRef.current);
    setBookOpen(false);
    setPulled(null);
  }, []);

  const openResumeBookDirect = useCallback(() => {
    setMenuOpen(false);
    setGameActive(false);
    setResumeScreen(false);
    setBookId("resume");
    setBookOpen(true);
  }, []);

  const openResumeScreen = useCallback(
    (fromMenu = false) => {
      if (fromMenu && !reduced) {
        triggerIrisFx("navigate", 880);
      }
      setMenuOpen(false);
      setGameActive(false);
      setLampOn(true);

      if (window.scrollY > 8) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { immediate: true });
        } else {
          window.scrollTo(0, 0);
        }
      }
      window.setTimeout(
        () => {
          setResumeScreen(true);
        },
        fromMenu && !reduced ? 200 : 60
      );
    },
    [reduced, triggerIrisFx]
  );

  const toggleCaseDetails = (id: string) => {
    setExpandedCases((prev) => ({ ...prev, [id]: !prev[id] }));
    window.setTimeout(() => ScrollTrigger.refresh(), 260);
  };

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const rootClasses = [
    "app-root",
    !lampOn ? "lights-off" : "",
    gameActive || resumeScreen ? "is-gaming" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const padHold =
    (code: string) => (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      dispatchSyntheticKey(code, "keydown");
    };

  const padRelease =
    (code: string) => (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      dispatchSyntheticKey(code, "keyup");
    };

  const displayPct = Math.min(100, Math.round(sceneReady ? Math.max(loadPct, 100) : loadPct));

  return (
    <div className={rootClasses}>
      {/* 6.9 Loading Veil */}
      {!veilRemoved && (
        <div
          className={`veil ${veilHidden ? "is-hidden" : ""}`}
          aria-hidden={veilHidden}
        >
          <div className="veil__sig-wrap">
            <img src={sigs.white} alt={profile.name} className="veil__sig" />
          </div>
          <div className="veil__bar">
            <span
              style={{
                transform: `scaleX(${Math.max(0.08, displayPct / 100).toFixed(2)})`,
              }}
            />
          </div>
          <p className="veil__label">Setting up the desk… {displayPct}%</p>
        </div>
      )}

      {/* Fixed Top Bar */}
      <header className="topbar">
        <button
          type="button"
          className="topbar__brand"
          onClick={() => go("home")}
          aria-label={`${profile.name} — Back to top`}
        >
          <img src={sigs.white} alt={profile.name} height={28} />
        </button>

        <div className="topbar__right">
          <button
            type="button"
            className="btn btn--ghost btn--sm font-times"
            onClick={() => openResumeScreen(false)}
          >
            Resume
          </button>
        </div>
      </header>

      {/* Warm Lamp Iris & Navigation Wipe Overlay */}
      <div
        className={`lamp-iris-fx ${irisFx !== "none" ? `is-${irisFx}` : ""}`}
        aria-hidden="true"
      >
        <span className="lamp-iris-fx__ring" />
        <span className="lamp-iris-fx__glow" />
      </div>

      {/* Ceiling Pull-Cord */}
      <PullCord
        menuOpen={menuOpen}
        lampOn={lampOn}
        onPull={handleCordPull}
      />

      {/* Ceiling Drop Menu */}
      <div
        className={`ceiling-menu ${menuOpen ? "is-open" : ""}`}
        aria-hidden={!menuOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) handleCordPull();
        }}
      >
        <nav className="ceiling-menu__board" aria-label="Main menu">
          <span className="eyebrow">Lights off · menu</span>
          <ol className="ceiling-menu__list">
            {NAV_ITEMS.map((item, idx) => (
              <li
                key={item.id}
                style={{ transitionDelay: `${0.18 + idx * 0.055}s` }}
              >
                <button
                  type="button"
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => go(item.id, true)}
                >
                  <span className="ceiling-menu__num">
                    0{idx + 1}
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
            <li style={{ transitionDelay: `${0.18 + 5 * 0.055}s` }}>
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => openResumeScreen(true)}
              >
                <span className="ceiling-menu__num">06</span>
                <span className="font-times">Resume</span>
              </button>
            </li>
          </ol>
          <p className="ceiling-menu__foot">
            Pull the cord again to switch the lamp back on.
          </p>
        </nav>
      </div>

      {/* Hover Tooltip for 3D Objects */}
      <div
        ref={tooltipRef}
        className={`scene-tooltip ${hoverLabel && !bookOpen && !menuOpen ? "is-visible" : ""}`}
        aria-hidden="true"
      >
        {hoverLabel}
      </div>

      <main>
        {/* 6. THE 3D HERO */}
        <section id="home" ref={heroRef} className="hero">
          <div className="hero__sticky">
            <DeskScene
              sceneOn={sceneOn}
              bookOpen={bookOpen}
              lampOn={lampOn}
              compact={compact}
              reduced={reduced}
              progressRef={progressRef}
              pulled={pulled}
              gameActive={gameActive}
              resumeScreen={resumeScreen}
              onToggleLamp={handleToggleLamp3D}
              onPowerOn={handlePowerOn}
              onPullBook={handlePullBook}
              onStartGame={() => setGameActive(true)}
              onExitGame={() => setGameActive(false)}
              onCloseResumeScreen={() => setResumeScreen(false)}
              onHoverLabel={setHoverLabel}
              onSceneReady={handleSceneReady}
            />

            {/* Hero Overlay Copy */}
            <div className="hero__copy">
              <div className="status-pill">
                <span className="status-pill__dot" aria-hidden="true" />
                <span>
                  {copy.status} · {profile.location} · {timeStr}{" "}
                  {profile.timezoneLabel}
                </span>
              </div>

              <h1 className="hero__title">
                Hi, I'm {profile.first}.
                <span className="hero__subtitle">{copy.headline}</span>
              </h1>

              <p className="hero__intro">{profile.intro}</p>

              <div className="hero__actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => go("work")}
                >
                  See my work
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => openResumeScreen(false)}
                >
                  Open my <span className="font-times">resume</span>
                </button>
              </div>

              <ul className="hero__stack" aria-label="Primary tech stack">
                {profile.stack.map((tech) => (
                  <li key={tech}>
                    <span aria-hidden="true">▸</span> {tech}
                  </li>
                ))}
              </ul>
            </div>

            {/* Power Prompt when lamp/computer is switched off and near screen */}
            {!lampOn && nearScreen && !menuOpen && (
              <div
                className="power-prompt"
                role="status"
                aria-live="polite"
              >
                <p className="power-prompt__title">
                  The computer is switched off.
                </p>
                <p className="power-prompt__sub">
                  Turn it on to keep scrolling.
                </p>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={handlePowerOn}
                >
                  Turn on the computer
                </button>
              </div>
            )}

            {/* Lamp & Interaction Tip */}
            <p className="lamp-tip" aria-hidden="true">
              Click the lamp · click a book to read · drag the mug, plant or
              mouse · click the screen to play
            </p>

            {/* Scroll Hint */}
            <div className="scroll-hint" aria-hidden="true">
              <span>Scroll to step into the screen</span>
              <i className="scroll-hint__line" />
            </div>

            {/* Bottom fade into page */}
            <div className="hero__fade" aria-hidden="true" />
          </div>
        </section>

        {/* 8.1 METRICS STRIP */}
        <section className="metrics" aria-label="Key results and metrics">
          {metrics.map((m, idx) => (
            <div key={idx} className="metrics__cell">
              <div className="metrics__value">{m.value}</div>
              <div className="metrics__label">{m.label}</div>
            </div>
          ))}
        </section>

        {/* 8.2 SELECTED WORK */}
        <section id="work" className="section work-section">
          <div className="section__head">
            <span className="eyebrow">Selected work</span>
            <ScrollHeading text={copy.work.heading} />
            <p className="section__intro fade-up">{copy.work.intro}</p>
          </div>

          <div className="case-stack">
            {caseStudies.map((cs, idx) => {
              const isExpanded = !!expandedCases[cs.id];
              return (
                <article
                  key={cs.id}
                  className="case-card"
                  style={
                    !compact ? { top: `${90 + idx * 18}px` } : undefined
                  }
                >
                  <div className="case-card__main">
                    <div className="case-card__left">
                      <span className="eyebrow">
                        0{idx + 1} · {cs.tag}
                      </span>
                      <h3 className="case-card__title">{cs.title}</h3>
                      <p className="case-card__summary">{cs.summary}</p>
                    </div>

                    <div
                      className="pipeline"
                      aria-label={`${cs.title} architecture pipeline`}
                    >
                      {cs.diagram.map((node, ni) => (
                        <div key={ni} className="pipeline__step">
                          <div
                            className={`pipeline__node pipeline__node--${node.kind}`}
                          >
                            {node.label}
                          </div>
                          {ni < cs.diagram.length - 1 && (
                            <div className="pipeline__link" aria-hidden="true">
                              <i className="pipeline__droplet" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="case-card__footer">
                      <div className="case-card__results">
                        {cs.result.map((r, ri) => (
                          <div key={ri} className="case-card__res">
                            <span className="case-card__res-val">
                              {r.value}
                            </span>
                            <span className="case-card__res-lbl">
                              {r.label}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="case-card__chips">
                        {cs.stack.map((tech) => (
                          <span key={tech} className="chip">
                            {tech}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="btn btn--ghost btn--sm case-card__toggle"
                        aria-expanded={isExpanded}
                        onClick={() => toggleCaseDetails(cs.id)}
                      >
                        {isExpanded
                          ? "Hide the details −"
                          : "How I did it +"}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="case-card__details">
                      <div>
                        <h4>The problem</h4>
                        <p>{cs.problem}</p>
                      </div>
                      <div>
                        <h4>What I did</h4>
                        <ul>
                          {cs.approach.map((step, si) => (
                            <li key={si}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* 8.3 PROJECTS */}
        <section
          id="projects"
          ref={projectsSecRef}
          className={`projects-section ${compact ? "projects-section--compact" : ""}`}
        >
          <div className="projects-section__head">
            <span className="eyebrow">Side projects</span>
            <ScrollHeading text={copy.projects.heading} />
          </div>

          <div ref={projectsTrackRef} className="projects-track">
            {projects.map((pr, idx) => (
              <article
                key={pr.title}
                data-proj={idx}
                className={`proj-card ${idx === 0 ? "proj-card--featured" : ""}`}
              >
                <span className="proj-card__glare" aria-hidden="true" />
                <div className="proj-card__visual">
                  <div className="proj-card__visual-inner">
                    {pr.image ? (
                      <img src={pr.image} alt={pr.title} loading="lazy" />
                    ) : (
                      <ChatMockup />
                    )}
                  </div>
                </div>

                <div className="proj-card__body">
                  <span className="eyebrow">{pr.tag}</span>
                  <h3>{pr.title}</h3>
                  <p>{pr.description}</p>
                  <div className="proj-card__chips">
                    {pr.stack.map((s) => (
                      <span key={s} className="chip">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="proj-card__actions">
                    {pr.live ? (
                      <a
                        href={pr.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="proj-link proj-link--live"
                      >
                        <span className="proj-link__dot" aria-hidden="true" />
                        <span className="proj-link__label">Live demo</span>
                        <span className="proj-link__arrow" aria-hidden="true">
                          ↗
                        </span>
                      </a>
                    ) : (
                      <span className="proj-link proj-link--soon">
                        <span className="proj-link__dot" aria-hidden="true" />
                        <span className="proj-link__label">Live soon</span>
                      </span>
                    )}
                    <a
                      href={pr.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proj-link proj-link--repo"
                    >
                      <span className="proj-link__label">GitHub</span>
                      <span className="proj-link__arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </div>
                </div>
              </article>
            ))}

            {/* Final "More on GitHub" card */}
            <article className="proj-card proj-card--more">
              <span className="proj-card__glare" aria-hidden="true" />
              <span className="eyebrow">Open source</span>
              <h3>{copy.projects.moreTitle}</h3>
              <div className="gh-hub__grid" aria-hidden="true">
                {Array.from({ length: 28 }).map((_, i) => (
                  <i
                    key={i}
                    style={{
                      animationDelay: `${(i % 14) * 0.11 + Math.floor(i / 14) * 0.06}s`,
                    }}
                  />
                ))}
              </div>
              <ul className="more-repos">
                {moreRepos.map((repo) => (
                  <li key={repo.name}>
                    <strong>{repo.name}</strong>
                    <span>{repo.note}</span>
                  </li>
                ))}
              </ul>
              <a
                href={profile.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--sm"
              >
                See everything ↗
              </a>
            </article>
          </div>
        </section>

        {/* 8.4 ROADMAP */}
        <Roadmap compact={compact} reduced={reduced} />

        {/* 8.5 SKILLS */}
        <section id="skills" className="section skills">
          <div className="section__head">
            <span className="eyebrow">Toolbox</span>
            <ScrollHeading text={copy.skillsHeading} />
          </div>

          <div className="skills__grid">
            {skills.map((grp) => (
              <div key={grp.group} className="skills__group">
                <h3 className="skills__group-title">{grp.group}</h3>
                <div className="skills__chips">
                  {grp.items.map((item) => (
                    <span key={item} className="chip skills__chip">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8.6 CONTACT */}
        <section id="contact" className="section contact-section">
          <div className="contact-grid">
            <div className="contact-copy">
              <span className="eyebrow">About &amp; contact</span>
              <h2 className="contact-heading">
                Let's <em>talk</em>.
              </h2>
              {copy.contactIntro && (
                <p className="contact-intro fade-up">{copy.contactIntro}</p>
              )}

              <div className="contact-links fade-up">
                <a
                  href={`mailto:${profile.links.email}`}
                  className="contact-link-row"
                >
                  <span>EMAIL</span>
                  <strong>{profile.links.email}</strong>
                </a>
                <a
                  href={profile.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-link-row"
                >
                  <span>LINKEDIN</span>
                  <strong>{linkedinHandle}</strong>
                </a>
                <a
                  href={profile.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-link-row"
                >
                  <span>GITHUB</span>
                  <strong>{githubHandle}</strong>
                </a>
              </div>
            </div>

            <div className="contact-desk-wrap">
              <ContactDesk
                compact={compact}
                onOpenResumeBook={openResumeBookDirect}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <span>
          © {copy.year} {profile.name}
        </span>
      </footer>

      {/* Game / Résumé Screen Bottom Bar (Desktop) */}
      {gameActive && (
        <div className="screen-bar" role="region" aria-label="Game controls">
          <span className="screen-bar__text">
            DEBUG RUN · ← → to move · Space to jump
          </span>

          <div className="touch-pad" aria-label="Touch controls">
            <button
              type="button"
              className="touch-pad__btn"
              aria-label="Move left"
              onPointerDown={padHold("ArrowLeft")}
              onPointerUp={padRelease("ArrowLeft")}
              onPointerLeave={padRelease("ArrowLeft")}
              onPointerCancel={padRelease("ArrowLeft")}
            >
              ◀
            </button>
            <button
              type="button"
              className="touch-pad__btn"
              aria-label="Move right"
              onPointerDown={padHold("ArrowRight")}
              onPointerUp={padRelease("ArrowRight")}
              onPointerLeave={padRelease("ArrowRight")}
              onPointerCancel={padRelease("ArrowRight")}
            >
              ▶
            </button>
            <button
              type="button"
              className="touch-pad__btn touch-pad__btn--jump"
              aria-label="Jump"
              onPointerDown={padHold("Space")}
              onPointerUp={padRelease("Space")}
              onPointerLeave={padRelease("Space")}
              onPointerCancel={padRelease("Space")}
            >
              ⤒
            </button>
          </div>

          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setGameActive(false)}
          >
            Exit Esc
          </button>
        </div>
      )}

      {resumeScreen && !compact && (
        <div className="screen-bar" role="region" aria-label="Résumé controls">
          <span className="screen-bar__text">
            {resumeFilename} · scroll to read
          </span>
          <a
            href={profile.links.resume}
            download={resumeFilename}
            className="btn btn--sm"
          >
            Download PDF ↓
          </a>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setResumeScreen(false)}
          >
            Close ✕
          </button>
        </div>
      )}

      {/* Compact Phone Full-Screen Résumé Sheet */}
      {resumeScreen && compact && (
        <div
          className="resume-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Résumé preview"
        >
          <header className="resume-sheet__bar">
            <span>{resumeFilename}</span>
            <div className="resume-sheet__actions">
              <a
                href={profile.links.resume}
                download={resumeFilename}
                className="btn btn--sm"
              >
                Download PDF ↓
              </a>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setResumeScreen(false)}
              >
                Close ✕
              </button>
            </div>
          </header>
          <div className="resume-sheet__body">
            <img src={resumePreview} alt={`${profile.name} Résumé`} />
          </div>
        </div>
      )}

      {/* Fixed Bottom Dock */}
      <nav
        className={`dock ${travelling ? "is-travelling" : ""}`}
        aria-label="Section navigation"
      >
        <div className="dock__links" ref={dockLinksRef}>
          <span className="dock__pill" ref={dockPillRef} aria-hidden="true" />
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dock__btn ${active === item.id ? "is-active" : ""}`}
              onClick={() => go(item.id)}
              aria-current={active === item.id ? "true" : undefined}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="dock__clock" aria-label={`Local time ${timeStr} ${profile.timezoneLabel}`}>
          <span className="status-pill__dot" aria-hidden="true" />
          <span>
            {timeStr} {profile.timezoneLabel}
          </span>
        </div>
      </nav>

      {/* CSS 3D Page-Flip Book Reader */}
      <ResumeBook
        open={bookOpen}
        bookId={bookId}
        onClose={handleCloseBook}
      />

      {/* Interactive Movable Portfolio Chatbot */}
      <PortfolioChat
        onNavigate={(id) => go(id, false)}
        onOpenResume={() => openResumeScreen(false)}
        onOpenBook={openResumeBookDirect}
      />
    </div>
  );
}
