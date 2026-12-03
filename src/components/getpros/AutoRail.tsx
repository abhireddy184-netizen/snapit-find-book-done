import { Children, useEffect, useRef, type ReactNode } from "react";

/**
 * Continuously sliding row of cards (endless loop).
 * - Content is rendered twice; the copy is inert and hidden from screen readers.
 * - Still a normal scroll container, so people can swipe or drag it by hand.
 * - Pauses on hover, touch and keyboard focus; resumes shortly after.
 * - Stays still for people who prefer reduced motion.
 */
export function AutoRail({ children, speed = 32, gap = 16, className = "", label }: { children: ReactNode; speed?: number; gap?: number; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let pos = el.scrollLeft;
    let paused = false;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    let last = performance.now();
    let raf = 0;
    let visible = true;

    // Distance after which the copy lines up exactly where the original started.
    const half = () => (copyRef.current && firstRef.current ? copyRef.current.offsetLeft - firstRef.current.offsetLeft : el.scrollWidth / 2);
    const wrap = () => {
      const h = half();
      if (h <= 0) return;
      if (pos >= h) pos -= h;
      if (pos < 0) pos += h;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      if (!paused && visible) {
        pos += speed * dt;
        wrap();
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(tick);
    };

    const pause = () => { paused = true; clearTimeout(resumeTimer); };
    const resume = (delay = 1800) => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => { pos = el.scrollLeft; wrap(); el.scrollLeft = pos; paused = false; }, delay);
    };
    // Keep our position in step with manual swipes, and loop while the user drags.
    const onScroll = () => {
      if (!paused) return;
      const h = half();
      if (el.scrollLeft >= h) el.scrollLeft -= h;
      else if (el.scrollLeft <= 0) el.scrollLeft += h;
      pos = el.scrollLeft;
    };

    const io = new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); });
    io.observe(el);

    const onEnter = () => pause();
    const onLeave = () => resume(600);
    const onDown = () => pause();
    const onUp = () => resume();
    const onFocusIn = () => pause();
    const onFocusOut = () => resume(600);

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("touchstart", onDown, { passive: true });
    el.addEventListener("touchend", onUp);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    el.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resumeTimer);
      io.disconnect();
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("touchstart", onDown);
      el.removeEventListener("touchend", onUp);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      el.removeEventListener("scroll", onScroll);
    };
  }, [speed]);

  const items = Children.toArray(children);
  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      className={`[scrollbar-width:none] [overscroll-behavior-x:contain] [&::-webkit-scrollbar]:hidden -mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6 ${className}`}
      style={{ maskImage: "linear-gradient(90deg, transparent, #000 16px, #000 calc(100% - 16px), transparent)" }}
    >
      <div className="flex w-max pb-2 pt-0.5" style={{ gap }}>
        <div ref={firstRef} className="flex shrink-0" style={{ gap }}>{items}</div>
        <div ref={copyRef} className="flex shrink-0" style={{ gap }} aria-hidden="true" inert>{items}</div>
      </div>
    </div>
  );
}
