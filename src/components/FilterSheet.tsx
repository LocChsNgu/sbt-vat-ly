import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

interface FilterSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

// Apple WWDC 2018 rubber-banding at over-drag boundaries
function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

// Apple exponential-decay momentum projection
function project(initialVelocityPxPerSec: number, decelerationRate = 0.998) {
  return (
    ((initialVelocityPxPerSec / 1000) * decelerationRate) /
    (1 - decelerationRate)
  );
}

export function FilterSheet({
  open,
  title,
  onClose,
  children,
}: FilterSheetProps) {
  const shouldReduceMotion = useReducedMotion();
  const y = useMotionValue(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const samplesRef = useRef<{ t: number; y: number }[]>([]);

  useEffect(() => {
    if (open) {
      y.set(0);
    }
  }, [open, y]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || draggingRef.current) return;
    draggingRef.current = true;
    startYRef.current = e.clientY - y.get();
    samplesRef.current = [{ t: performance.now(), y: e.clientY }];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const rawDelta = e.clientY - startYRef.current;
    const sheetH = sheetRef.current?.offsetHeight ?? 420;
    const nextY = rawDelta < 0 ? rubberband(rawDelta, sheetH, 0.55) : rawDelta;
    y.set(nextY);

    const now = performance.now();
    samplesRef.current.push({ t: now, y: e.clientY });
    if (samplesRef.current.length > 5) {
      samplesRef.current.shift();
    }
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    const samples = samplesRef.current;
    let velocityPxPerSec = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = Math.max(1, last.t - first.t);
      velocityPxPerSec = ((last.y - first.y) / dt) * 1000;
    }

    const currentY = y.get();
    const projectedY = currentY + project(velocityPxPerSec, 0.995);
    const sheetH = sheetRef.current?.offsetHeight ?? 420;

    if (projectedY > sheetH * 0.35 || velocityPxPerSec > 750) {
      animate(y, sheetH + 40, {
        type: "spring",
        bounce: 0,
        duration: 0.28,
        velocity: velocityPxPerSec,
        onComplete: onClose,
      });
    } else {
      animate(y, 0, {
        type: "spring",
        bounce: 0.16,
        duration: 0.36,
        velocity: velocityPxPerSec,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
      />

      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
        animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0.18 }
            : { type: "spring", bounce: 0.12, duration: 0.38 }
        }
        style={shouldReduceMotion ? undefined : { y }}
        className="glass-popover relative z-10 w-full max-h-[82vh] overflow-hidden rounded-t-3xl pb-6"
      >
        {/* Drag handle zone */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="flex touch-none flex-col items-center px-4 pt-3 pb-2 cursor-grab active:cursor-grabbing"
        >
          <span className="h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
          <div className="mt-3 flex w-full items-center justify-between">
            <h3 className="type-heading text-[var(--text-primary)]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="pressable rounded-full bg-[var(--bg-subtle)] p-1.5 text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[65vh] overflow-y-auto px-4 pb-2">{children}</div>
      </motion.div>
    </div>
  );
}
