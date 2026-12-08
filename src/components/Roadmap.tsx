import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { copy, journey } from "../data";

gsap.registerPlugin(ScrollTrigger);

interface RoadmapProps {
  compact: boolean;
  reduced: boolean;
}

const DESKTOP_PATH =
  "M 40 400 C 200 400, 210 150, 380 150 S 560 420, 760 400 S 960 130, 1160 150 S 1360 420, 1560 280";
const PHONE_PATH =
  "M 100 20 C 185 110, 185 220, 100 300 S 15 470, 100 560 S 185 740, 100 880";

interface StopPoint {
  x: number;
  y: number;
  t: number;
}

export function Roadmap({ compact, reduced }: RoadmapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const litPathRef = useRef<SVGPathElement>(null);
  const measurePathRef = useRef<SVGPathElement>(null);
  const travellerRef = useRef<SVGGElement>(null);

  const [stops, setStops] = useState<StopPoint[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(
    reduced ? journey.length - 1 : 0
  );
  const [progVal, setProgVal] = useState<number>(reduced ? 1 : 0);

  const pathD = compact ? PHONE_PATH : DESKTOP_PATH;
  const viewBox = compact ? "0 0 200 900" : "0 0 1600 560";

  // Measure path & compute milestone coordinates
  useEffect(() => {
    const pathEl = measurePathRef.current;
    if (!pathEl) return;
    const totalLen = pathEl.getTotalLength();
    const n = journey.length;
    const computed: StopPoint[] = [];
    for (let i = 0; i < n; i++) {
      const t = 0.03 + (i / Math.max(1, n - 1)) * 0.94;
      const pt = pathEl.getPointAtLength(t * totalLen);
      computed.push({ x: pt.x, y: pt.y, t });
    }
    setStops(computed);

    if (litPathRef.current) {
      litPathRef.current.style.strokeDasharray = `${totalLen}`;
      litPathRef.current.style.strokeDashoffset = reduced ? "0" : `${totalLen}`;
    }

    if (travellerRef.current && computed.length > 0) {
      const targetPt = reduced
        ? pathEl.getPointAtLength(totalLen)
        : pathEl.getPointAtLength(0);
      travellerRef.current.setAttribute(
        "transform",
        `translate(${targetPt.x.toFixed(1)}, ${targetPt.y.toFixed(1)})`
      );
    }
  }, [pathD, reduced]);

  // Set up pinned GSAP ScrollTrigger
  useEffect(() => {
    if (reduced) {
      setActiveIdx(journey.length - 1);
      setProgVal(1);
      return;
    }

    const sec = sectionRef.current;
    const lit = litPathRef.current;
    const meas = measurePathRef.current;
    if (!sec || !lit || !meas) return;

    const totalLen = meas.getTotalLength();
    lit.style.strokeDasharray = `${totalLen}`;
    lit.style.strokeDashoffset = `${totalLen}`;

    const n = journey.length;
    const stopTs = journey.map(
      (_, i) => 0.03 + (i / Math.max(1, n - 1)) * 0.94
    );

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sec,
        start: "top top",
        end: () => `+=${window.innerHeight * (compact ? 3.2 : 4)}`,
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        refreshPriority: -2,
        onUpdate: (self) => {
          const p = self.progress;
          setProgVal(p);
          lit.style.strokeDashoffset = `${totalLen * (1 - p)}`;

          const pt = meas.getPointAtLength(p * totalLen);
          if (travellerRef.current) {
            travellerRef.current.setAttribute(
              "transform",
              `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`
            );
          }

          let idx = 0;
          for (let i = 0; i < stopTs.length; i++) {
            if (stopTs[i] <= p + 0.005) idx = i;
          }
          setActiveIdx(idx);
        },
      });
    }, sec);

    return () => {
      ctx.revert();
    };
  }, [compact, reduced]);

  const current = useMemo(
    () => journey[Math.max(0, Math.min(journey.length - 1, activeIdx))],
    [activeIdx]
  );

  return (
    <section
      id="experience"
      ref={sectionRef}
      className={`roadmap ${compact ? "roadmap--compact" : ""}`}
      aria-label="Career Roadmap"
    >
      <div className="roadmap__inner">
        <div className="roadmap__top">
          <div className="roadmap__head">
            <span className="eyebrow">The roadmap</span>
            <h2>{copy.roadmapHeading}</h2>
            {!reduced && (
              <p className="roadmap__hint">Keep scrolling to travel the road</p>
            )}
          </div>

          <div className="roadmap__panel" aria-live="polite">
            <div className="roadmap__year-outline" aria-hidden="true">
              {current.year}
            </div>
            <div className="roadmap__panel-body">
              <div className="roadmap__panel-meta">
                <span className="chip chip--warm">{current.tag}</span>
                <span className="roadmap__place">{current.place}</span>
              </div>
              <h3 className="roadmap__title">{current.title}</h3>
              <p className="roadmap__text">{current.text}</p>

              <div className="roadmap__counter">
                <span>{String(activeIdx + 1).padStart(2, "0")}</span>
                <span className="roadmap__bar">
                  <i
                    style={{
                      transform: `scaleX(${Math.max(0.06, progVal).toFixed(3)})`,
                    }}
                  />
                </span>
                <span>{String(journey.length).padStart(2, "0")}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="roadmap__stage">
          <svg
            className="roadmap__svg"
            viewBox={viewBox}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="roadLitGrad"
                x1="0%"
                y1="0%"
                x2={compact ? "0%" : "100%"}
                y2={compact ? "100%" : "0%"}
              >
                <stop offset="0%" stopColor="#f2a65a" />
                <stop offset="50%" stopColor="#ffcf8f" />
                <stop offset="100%" stopColor="#7aa8ff" />
              </linearGradient>
              <filter id="roadGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Hidden measurement path */}
            <path ref={measurePathRef} d={pathD} fill="none" stroke="none" />

            {/* Wide dark road bed */}
            <path
              d={pathD}
              fill="none"
              stroke="rgba(20, 30, 56, 0.9)"
              strokeWidth={compact ? 18 : 28}
              strokeLinecap="round"
            />

            {/* Dashed centre line */}
            <path
              d={pathD}
              fill="none"
              stroke="rgba(160, 180, 230, 0.22)"
              strokeWidth={compact ? 2 : 2.5}
              strokeDasharray="10 12"
              strokeLinecap="round"
            />

            {/* Lit gradient path */}
            <path
              ref={litPathRef}
              d={pathD}
              fill="none"
              stroke="url(#roadLitGrad)"
              strokeWidth={compact ? 6 : 8}
              strokeLinecap="round"
              filter="url(#roadGlow)"
            />

            {/* Milestone stops */}
            {stops.map((st, i) => {
              const reached = reduced || progVal + 0.005 >= st.t;
              const isCurrent = i === activeIdx;
              const labelOffset = compact
                ? { dx: i % 2 === 0 ? -34 : 34, dy: 5 }
                : { dx: 0, dy: i % 2 === 0 ? -34 : 42 };
              return (
                <g
                  key={`${journey[i].year}-${i}`}
                  className={`roadmap__stop ${reached ? "is-lit" : ""} ${isCurrent ? "is-current" : ""}`}
                  transform={`translate(${st.x.toFixed(1)}, ${st.y.toFixed(1)})`}
                  onClick={() => setActiveIdx(i)}
                  style={{ cursor: "pointer" }}
                >
                  <circle
                    className="roadmap__halo"
                    r={compact ? 16 : 22}
                    fill={
                      isCurrent
                        ? "rgba(242, 166, 90, 0.24)"
                        : reached
                          ? "rgba(122, 168, 255, 0.14)"
                          : "rgba(160, 180, 230, 0.05)"
                    }
                    stroke={
                      isCurrent
                        ? "rgba(242, 166, 90, 0.65)"
                        : "rgba(160, 180, 230, 0.18)"
                    }
                    strokeWidth="1.5"
                  />
                  <circle
                    r={compact ? 7 : 9}
                    fill={reached ? "#f2a65a" : "#1b2642"}
                    stroke="#04060d"
                    strokeWidth="2.5"
                  />
                  <text
                    x={labelOffset.dx}
                    y={labelOffset.dy}
                    textAnchor="middle"
                    className="roadmap__stop-year"
                    fill={reached ? "#e9edf5" : "#8f9ab2"}
                  >
                    {journey[i].year}
                  </text>
                </g>
              );
            })}

            {/* Glowing traveller dot */}
            <g ref={travellerRef}>
              <circle
                r={compact ? 13 : 17}
                fill="rgba(255, 207, 143, 0.35)"
                filter="url(#roadGlow)"
              />
              <circle r={compact ? 6 : 8} fill="#fff5df" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
