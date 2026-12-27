// =====================================================================
// motion.jsx — animation ke chhote helpers. Har animation ya to load par ek baar
// chalti hai, ya user ke kisi action ka jawab hoti hai.
// "Reduce motion" setting on ho to sab bina animation ke turant dikhta hai.
// =====================================================================
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const calm = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// Element screen par aaya ya nahi (ek baar true hua to true hi rehta hai)
export function useInView() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(
    () => calm() || !("IntersectionObserver" in window),
  );
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setSeen(true),
      { threshold: 0.25 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

// Number Roll: screen par aate hi 0 se value tak ginta hai.
// Baad mein value badle to purani value se nayi tak ginta hai.
// Screen reader ko hamesha asli (final) value milti hai.
export function Roll({ value, format = String, duration = 900 }) {
  const [ref, seen] = useInView();
  const [shown, setShown] = useState(() => (calm() ? value : 0));
  const current = useRef(shown);
  useEffect(() => {
    if (!seen) return;
    const from = current.current;
    const put = (n) => {
      current.current = n;
      setShown(n);
    };
    if (calm() || from === value) return put(value);
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      put(t === 1 ? value : Math.round(from + (value - from) * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, value, duration]);
  return (
    <span ref={ref}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

// Tabs: ek hi highlight chune hue tab par slide karta hai
export function Tabs({ options, value, onChange, label }) {
  const box = useRef(null);
  const [mark, setMark] = useState(null);
  useLayoutEffect(() => {
    const place = () => {
      const b = box.current?.querySelector('[aria-pressed="true"]');
      if (b) setMark({ x: b.offsetLeft, w: b.offsetWidth });
    };
    place();
    // Font load ya screen size badalne par highlight dobara sahi jagah
    const ro = new ResizeObserver(place);
    ro.observe(box.current);
    [...box.current.querySelectorAll("button")].forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, [value]);
  return (
    <div className="tabs" role="group" aria-label={label} ref={box}>
      {mark && (
        <span
          className="tab-mark"
          aria-hidden="true"
          style={{ width: mark.w, transform: `translateX(${mark.x}px)` }}
        />
      )}
      {options.map((o) => (
        <button key={o} aria-pressed={o === value} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

// Lead ka stage badle to card apne naye column tak slide kare.
// Browser support na ho to bas update ho jaata hai.
export function slideCards(change) {
  if (!document.startViewTransition || calm()) return change();
  const name = (on) =>
    document.querySelectorAll("[data-card]").forEach((el) => {
      el.style.viewTransitionName = on ? `card-${el.dataset.card}` : "";
    });
  name(true);
  const run = document.startViewTransition(() => {
    flushSync(change);
    name(true);
  });
  run.finished.finally(() => name(false));
}
