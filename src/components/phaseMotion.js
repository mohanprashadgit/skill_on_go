import { useEffect, useRef } from "react";

export const wrapIndex = (index, count) => (index % count + count) % count;
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useSwipe(onStep) {
  const start = useRef(null);
  const suppressClick = useRef(false);
  return {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick.current = false;
      start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    },
    onPointerMove(event) {
      const origin = start.current;
      if (origin?.id !== event.pointerId || suppressClick.current) return;
      const distance = event.clientX - origin.x;
      if (Math.abs(distance) < 24 || Math.abs(distance) < Math.abs(event.clientY - origin.y)) return;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      onStep(distance < 0 ? 1 : -1);
    },
    onPointerUp() { start.current = null; },
    onPointerCancel() { start.current = null; },
    onClickCapture(event) {
      if (suppressClick.current && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
      suppressClick.current = false;
    },
  };
}

export function useSectionReveal(ref) {
  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion() || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.revealed = "true";
      observer.disconnect();
    }, { threshold: 0.08 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
}
