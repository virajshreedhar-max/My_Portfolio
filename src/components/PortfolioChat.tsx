import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  about,
  caseStudies,
  copy,
  experience,
  profile,
  projects,
  skills,
} from "../data";
import { profilePhoto } from "../derived";

export interface PortfolioChatProps {
  onNavigate: (sectionId: string) => void;
  onOpenResume: () => void;
  onOpenBook: () => void;
}

interface ChatAction {
  label: string;
  kind: "section" | "resume" | "book" | "link" | "copy-email";
  target?: string;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  actions?: ChatAction[];
}

const SUGGESTIONS = [
  "About Viraj",
  "Top AI/ML projects",
  "Tech stack & skills",
  "Education & CGPA",
  "Contact & Hire",
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

function buildBotReply(rawQuery: string): {
  text: string;
  actions?: ChatAction[];
} {
  const q = rawQuery.toLowerCase().trim();

  if (
    /\b(hi|hello|hey|hola|namaste|sup|yo|good morning|good afternoon|good evening|good night)\b/.test(
      q
    )
  ) {
    return {
      text: `Hi, ${getTimeGreeting().toLowerCase()}! How can I help you?`,
      actions: [
        { label: "Explore Projects →", kind: "section", target: "projects" },
        { label: "Open Resume", kind: "resume" },
      ],
    };
  }

  if (
    q.includes("cineai") ||
    q.includes("movie") ||
    q.includes("recommend")
  ) {
    const cine = caseStudies[0];
    return {
      text: `${cine.title}: ${cine.summary} Built with ${cine.stack.join(", ")} — ${cine.result.map((r) => `${r.value} ${r.label}`).join(" · ")}.`,
      actions: [
        { label: "View Case Study →", kind: "section", target: "work" },
        {
          label: "GitHub Profile ↗",
          kind: "link",
          target: profile.links.github,
        },
      ],
    };
  }

  if (
    q.includes("phish") ||
    q.includes("web checker") ||
    q.includes("web-checker") ||
    q.includes("security") ||
    q.includes("url")
  ) {
    const wc = projects.find((p) => p.title.toLowerCase().includes("web"));
    return {
      text: `Web-Checker is Viraj's offline lexical phishing detector (${wc ? wc.stack.join(", ") : "ML + security stack"}) — it flags malicious links without ever hitting the network. ${wc ? wc.description : ""}`,
      actions: [
        ...(wc?.live
          ? [{ label: "Try Live Demo ↗", kind: "link" as const, target: wc.live }]
          : []),
        ...(wc?.repo
          ? [{ label: "Source Code ↗", kind: "link" as const, target: wc.repo }]
          : []),
      ],
    };
  }

  if (
    q.includes("dlftd") ||
    q.includes("forgotten") ||
    q.includes("c project") ||
    q.includes("socket")
  ) {
    const dl = projects.find((p) => p.title.toLowerCase().includes("dlftd"));
    return {
      text: `DLFTD is a C task engine written from scratch — ${dl ? dl.stack.join(", ") : "custom socket HTTP server, linked lists, sorting & search"}. ${dl ? dl.description : ""}`,
      actions: [
        { label: "See Projects →", kind: "section", target: "projects" },
        ...(dl?.repo
          ? [{ label: "GitHub Repo ↗", kind: "link" as const, target: dl.repo }]
          : []),
      ],
    };
  }

  if (
    q.includes("tech heist") ||
    q.includes("blackout") ||
    q.includes("hackathon") ||
    q.includes("award") ||
    q.includes("winner") ||
    q.includes("nexora")
  ) {
    return {
      text: `${about.award}. In a 4-person sprint, Viraj led the Identity & Access Control and live incident analytics modules. He also served as Technical Team Member & Student Coordinator for NEXORA 2026 at S-VYASA.`,
      actions: [
        { label: "Read Case Study →", kind: "section", target: "work" },
        { label: "View Journey →", kind: "section", target: "journey" },
      ],
    };
  }

  if (
    q.includes("project") ||
    q.includes("built") ||
    q.includes("work") ||
    q.includes("portfolio")
  ) {
    const names = projects.map((p) => p.title.split("—")[0].trim()).join(", ");
    return {
      text: `Viraj's flagship builds include ${names}. Highlights: CineAI (hybrid ML movie recommender, 94.7% precision), Operation Blackout (1st Place Tech Heist emergency platform), Web Checker (32-feature phishing ML), and DLFTD (custom C HTTP server).`,
      actions: [
        { label: "Selected Work →", kind: "section", target: "work" },
        { label: "Projects Gallery →", kind: "section", target: "projects" },
      ],
    };
  }

  if (
    q.includes("skill") ||
    q.includes("stack") ||
    q.includes("language") ||
    q.includes("python") ||
    q.includes("tool") ||
    q.includes("tech")
  ) {
    const summary = skills
      .map((g) => `${g.group}: ${g.items.join(", ")}`)
      .join(" | ");
    return {
      text: `Here is Viraj's core toolbox — ${summary}.`,
      actions: [
        { label: "Jump to Toolbox →", kind: "section", target: "skills" },
      ],
    };
  }

  if (
    q.includes("educat") ||
    q.includes("mca") ||
    q.includes("bca") ||
    q.includes("college") ||
    q.includes("university") ||
    q.includes("cgpa") ||
    q.includes("degree") ||
    q.includes("study")
  ) {
    return {
      text: `Viraj is pursuing his MCA in AI, Machine Learning & Data Science at S-VYASA Deemed to be University, Bangalore (2025–2027, CGPA: 8.7). Previously, he completed his BCA at MGM College, Udupi (2022–2025, CGPA: 7.0).`,
      actions: [
        { label: "Career Roadmap →", kind: "section", target: "journey" },
        { label: "Open Resume", kind: "resume" },
      ],
    };
  }

  if (
    q.includes("contact") ||
    q.includes("email") ||
    q.includes("hire") ||
    q.includes("intern") ||
    q.includes("reach") ||
    q.includes("linkedin") ||
    q.includes("github") ||
    q.includes("phone") ||
    q.includes("location")
  ) {
    return {
      text: `Viraj is based in ${profile.location} and is ${copy.status.toLowerCase()}. You can email him at ${profile.links.email}, connect on LinkedIn, or browse his code on GitHub!`,
      actions: [
        { label: "Copy Email", kind: "copy-email" },
        {
          label: "LinkedIn ↗",
          kind: "link",
          target: profile.links.linkedin,
        },
        {
          label: "GitHub ↗",
          kind: "link",
          target: profile.links.github,
        },
        { label: "Contact Desk →", kind: "section", target: "contact" },
      ],
    };
  }

  if (q.includes("resume") || q.includes("cv") || q.includes("book")) {
    return {
      text: `You can inspect Viraj's 1-page Software Engineer resume right on the 3D monitor, flip through the interactive 3D Resume Book, or download the PDF directly.`,
      actions: [
        { label: "Open Resume Viewer", kind: "resume" },
        { label: "Flip Resume Book", kind: "book" },
        {
          label: "Download PDF ↓",
          kind: "link",
          target: profile.links.resume,
        },
      ],
    };
  }

  if (
    q.includes("who") ||
    q.includes("about") ||
    q.includes("viraj") ||
    q.includes("tell me") ||
    q.includes("experience")
  ) {
    const exp = experience[0];
    return {
      text: `${profile.name} is an ${profile.role} based in ${profile.location}. ${about.paragraphs[0]} Recent highlight: ${exp ? `${exp.role} at ${exp.company} (${exp.period})` : about.award}.`,
      actions: [
        { label: "Open About Book", kind: "book" },
        { label: "View Work →", kind: "section", target: "work" },
        { label: "Contact Viraj →", kind: "section", target: "contact" },
      ],
    };
  }

  return {
    text: `Great question! Viraj Hegde is an ${profile.role} in ${profile.location} (MCA @ S-VYASA, 8.7 CGPA) specializing in ${profile.stack.join(", ")}. Would you like to explore his AI/ML projects, skills, resume, or contact details?`,
    actions: [
      { label: "AI/ML Work →", kind: "section", target: "work" },
      { label: "Skills →", kind: "section", target: "skills" },
      { label: "Open Resume", kind: "resume" },
      { label: "LinkedIn ↗", kind: "link", target: profile.links.linkedin },
    ],
  };
}

export function PortfolioChat({
  onNavigate,
  onOpenResume,
  onOpenBook,
}: PortfolioChatProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "bot",
      text: `Hi, ${getTimeGreeting().toLowerCase()}! How can I help you?`,
    },
  ]);

  // Direct DOM 60fps GPU-composited drag (zero React re-renders during drag).
  // The transform lives on an inner layer so it never fights the panel's
  // open/close scale transition on the same element.
  const layerRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragState = useRef<{
    active: boolean;
    captured: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    movedPx: number;
  }>({
    active: false,
    captured: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
    movedPx: 0,
  });

  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const applyTransform = (x: number, y: number) => {
    offsetRef.current.x = x;
    offsetRef.current.y = y;
    if (layerRef.current) {
      layerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  };

  // Keep widget cleanly inside viewport on phone rotation / window resize
  useEffect(() => {
    const clampToViewport = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 760 && open) {
        // On phone screen when open, snap horizontally so panel aligns cleanly centered
        applyTransform(0, 0);
        return;
      }
      const maxLeftShift = -(vw - 124);
      const maxUpShift = -(vh - 140);
      const cx = Math.max(maxLeftShift, Math.min(8, offsetRef.current.x));
      const cy = Math.max(maxUpShift, Math.min(44, offsetRef.current.y));
      applyTransform(cx, cy);
    };

    clampToViewport();
    window.addEventListener("resize", clampToViewport, { passive: true });
    return () => window.removeEventListener("resize", clampToViewport);
  }, [open]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  useEffect(() => {
    if (open && window.innerWidth > 760) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (
      (e.target as HTMLElement).closest(".pchat__close") ||
      (e.target as HTMLElement).closest(".pchat__reset")
    ) {
      return;
    }
    dragState.current = {
      active: true,
      captured: false,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: offsetRef.current.x,
      origY: offsetRef.current.y,
      movedPx: 0,
    };
  };

  const moveDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragState.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startClientX;
    const dy = e.clientY - d.startClientY;
    const dist = Math.hypot(dx, dy);
    if (dist > d.movedPx) d.movedPx = dist;
    if (dist < 5) return;

    if (!d.captured) {
      try {
        e.currentTarget.setPointerCapture(d.pointerId);
        d.captured = true;
      } catch {
        // ignore
      }
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panelW = open ? Math.min(380, vw - 24) : 116;
    const maxLeftShift = -(vw - panelW - 24);
    const maxUpShift = -(vh - (open ? 420 : 130));
    const nx = Math.max(maxLeftShift, Math.min(8, d.origX + dx));
    const ny = Math.max(maxUpShift, Math.min(44, d.origY + dy));
    applyTransform(nx, ny);
  };

  const endDrag = (
    e: ReactPointerEvent<HTMLElement>,
    toggleOnClick = false
  ) => {
    const d = dragState.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    if (d.captured) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      d.captured = false;
    }
    if (toggleOnClick && d.movedPx < 6) {
      setOpen((prev) => !prev);
    }
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || typing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    window.setTimeout(() => {
      const reply = buildBotReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: reply.text,
          actions: reply.actions,
        },
      ]);
      setTyping(false);
    }, 280);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const runAction = (act: ChatAction) => {
    if (act.kind === "section" && act.target) {
      onNavigate(act.target);
      if (window.innerWidth <= 760) setOpen(false);
      return;
    }
    if (act.kind === "resume") {
      onOpenResume();
      if (window.innerWidth <= 760) setOpen(false);
      return;
    }
    if (act.kind === "book") {
      onOpenBook();
      setOpen(false);
      return;
    }
    if (act.kind === "copy-email") {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(profile.links.email).then(() => {
          setCopiedEmail(true);
          setTimeout(() => setCopiedEmail(false), 1800);
        });
      } else {
        window.location.href = `mailto:${profile.links.email}`;
      }
      return;
    }
    if (act.kind === "link" && act.target) {
      window.open(act.target, "_blank", "noopener,noreferrer");
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: "bot",
        text: `Hi, ${getTimeGreeting().toLowerCase()}! How can I help you?`,
      },
    ]);
  };

  return (
    <div className={`pchat ${open ? "is-open" : ""}`}>
      <div ref={layerRef} className="pchat__layer">
      {/* Chat Window */}
      <section
        className="pchat__panel"
        aria-label="Ask V Assistant"
        aria-hidden={!open}
      >
        <header
          className="pchat__header"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={(e) => endDrag(e, false)}
          onPointerCancel={(e) => endDrag(e, false)}
          title="Drag header to move chat window"
        >
          <div className="pchat__identity">
            <span className="pchat__avatar-wrap">
              <img
                src={profilePhoto}
                alt={profile.first}
                className="pchat__avatar"
                draggable={false}
              />
              <span className="pchat__online" aria-hidden="true" />
            </span>
            <div className="pchat__meta">
              <strong className="pchat__title">Ask V</strong>
              <span className="pchat__subtitle">
                Portfolio Assistant · Online
              </span>
            </div>
          </div>
          <div className="pchat__head-btns">
            <button
              type="button"
              className="pchat__reset"
              onClick={clearChat}
              aria-label="Reset conversation"
              title="Reset chat"
            >
              ↺
            </button>
            <button
              type="button"
              className="pchat__close"
              onClick={() => setOpen(false)}
              aria-label="Close Ask V"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="pchat__messages" ref={bodyRef} data-lenis-prevent>
          {messages.map((m) => (
            <div
              key={m.id}
              className={`pchat__msg pchat__msg--${m.sender}`}
            >
              <div className="pchat__bubble">{m.text}</div>
              {m.actions && m.actions.length > 0 && (
                <div className="pchat__actions">
                  {m.actions.map((act, idx) =>
                    act.kind === "link" && act.target ? (
                      <a
                        key={idx}
                        href={act.target}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pchat__action-chip"
                      >
                        {act.label}
                      </a>
                    ) : (
                      <button
                        key={idx}
                        type="button"
                        className="pchat__action-chip"
                        onClick={() => runAction(act)}
                      >
                        {act.kind === "copy-email" && copiedEmail
                          ? "Email copied ✓"
                          : act.label}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}

          {typing && (
            <div className="pchat__msg pchat__msg--bot">
              <div
                className="pchat__bubble pchat__typing"
                aria-label="Ask V typing"
              >
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <div className="pchat__chips" data-lenis-prevent>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              className="pchat__chip"
              onClick={() => sendMessage(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <form className="pchat__form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask V anything..."
            aria-label="Message Ask V"
          />
          <button
            type="submit"
            className="pchat__send"
            disabled={!input.trim() || typing}
            aria-label="Send message"
          >
            ↑
          </button>
        </form>
      </section>

      {/* Movable Floating Launcher Button */}
      <button
        type="button"
        className="pchat__fab"
        aria-expanded={open}
        aria-label={open ? "Close Ask V" : "Open Ask V (drag to move)"}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={(e) => endDrag(e, true)}
        onPointerCancel={(e) => endDrag(e, false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
      >
        <span className="pchat__fab-icon" aria-hidden="true">
          {open ? (
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <path
                d="M12 3c4.97 0 9 3.58 9 8 0 4.42-4.03 8-9 8-1.18 0-2.31-.2-3.35-.57L4 20l1.33-3.66C4.49 15.08 3 13.15 3 11c0-4.42 4.03-8 9-8Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="8.8" cy="11" r="1.15" fill="currentColor" />
              <circle cx="12" cy="11" r="1.15" fill="currentColor" />
              <circle cx="15.2" cy="11" r="1.15" fill="currentColor" />
            </svg>
          )}
        </span>
        <span className="pchat__fab-label">{open ? "Close" : "Ask V"}</span>
      </button>
      </div>
    </div>
  );
}
