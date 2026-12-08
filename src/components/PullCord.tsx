import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

interface PullCordProps {
  menuOpen: boolean;
  lampOn: boolean;
  onPull: () => void;
}

export function PullCord({ menuOpen, lampOn, onPull }: PullCordProps) {
  const [pullPx, setPullPx] = useState(0);
  const [releasing, setReleasing] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    startY: number;
    maxMoved: number;
    pointerId: number;
  }>({
    active: false,
    startY: 0,
    maxMoved: 0,
    pointerId: -1,
  });
  const lastTriggerRef = useRef(0);

  const triggerPull = (withTug = false) => {
    const now = performance.now();
    if (now - lastTriggerRef.current < 450) return;
    lastTriggerRef.current = now;

    if (withTug) {
      setReleasing(false);
      setPullPx(34);
      setTimeout(() => {
        setReleasing(true);
        setPullPx(0);
      }, 120);
    }
    onPull();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setReleasing(false);
    dragRef.current = {
      active: true,
      startY: e.clientY,
      maxMoved: 0,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const rawDy = Math.max(0, e.clientY - dragRef.current.startY);
    dragRef.current.maxMoved = Math.max(dragRef.current.maxMoved, rawDy);
    // Rubber-band resistance up to 110px
    const damped = Math.min(110, 110 * (1 - Math.exp(-rawDy / 85)));
    setPullPx(damped);
  };

  const finishPointer = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.maxMoved;
    const currentPull = pullPx;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    setReleasing(true);
    setPullPx(0);

    if (currentPull >= 55) {
      triggerPull(false);
    } else if (moved < 8) {
      triggerPull(true);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Keyboard activation (Enter/Space) fires click with detail === 0;
    // mouse/touch clicks were already handled by pointerdown/pointerup unless synthesized.
    if (e.detail === 0 || !dragRef.current.active) {
      triggerPull(true);
    }
  };

  return (
    <button
      type="button"
      className={`pull-cord ${releasing ? "is-releasing" : ""} ${lampOn ? "is-lit" : "is-off"}`}
      style={{ ["--pull" as string]: `${pullPx.toFixed(1)}px` }}
      aria-pressed={menuOpen}
      aria-label={
        menuOpen
          ? "Pull cord to close navigation menu and switch the lamp on"
          : "Pull cord to switch off the lamp and drop the navigation menu"
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onClick={handleClick}
    >
      <span className="pull-cord__line" aria-hidden="true" />
      <span className="pull-cord__knob" aria-hidden="true" />
      <span className="pull-cord__hint" aria-hidden="true">
        {menuOpen ? "pull again" : "pull"}
      </span>
    </button>
  );
}
