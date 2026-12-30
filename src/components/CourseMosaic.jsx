import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowUpRight, X } from "lucide-react";
import { COURSE_SCHEDULE } from "../data/vibeCodingPlan";
import { reducedMotion, useSwipe } from "./phaseMotion";

export const sessionImage = (day) => `./images/vibe-coding/session-${day}.webp`;

const columns = [
  [{ day: 1 }, { day: 4 }, { day: 7 }],
  [{ day: 2 }, { day: 5 }, { day: 3 }],
  [{ day: 6 }, { day: 3, image: "./images/hero/browser-game.webp", title: "Interactive browser games" },
    { day: 2, image: "./images/hero/responsive-react.webp", title: "Responsive web design" }],
];

export default function CourseMosaic({ onOpenPlan }) {
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(reducedMotion);
  const [selected, setSelected] = useState(null);
  const stage = useRef(null);
  const dialog = useRef(null);
  const art = useRef(null);
  const opener = useRef(null);
  const swipe = useSwipe((direction) => {
    for (const track of stage.current.querySelectorAll(".course-mosaic-track")) {
      const loop = track.getAnimations()[0];
      if (!loop || loop.currentTime === null) continue;
      const duration = loop.effect.getTiming().duration;
      loop.currentTime = (loop.currentTime + direction * 2200 + duration) % duration;
    }
  });

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!selected) return;
    const panel = dialog.current;
    const image = art.current;
    const from = opener.current.getBoundingClientRect();
    panel.showModal();
    if (reducedMotion() || !from.width) return;
    const to = image.getBoundingClientRect();
    const proxy = image.cloneNode();
    proxy.className = "course-mosaic-proxy";
    Object.assign(proxy.style, {
      left: `${to.left}px`, top: `${to.top}px`,
      width: `${to.width}px`, height: `${to.height}px`,
    });
    panel.append(proxy);
    image.style.visibility = "hidden";
    const cleanup = () => { proxy.remove(); image.style.removeProperty("visibility"); };
    const motion = gsap.fromTo(proxy, {
      x: from.left - to.left, y: from.top - to.top,
      scaleX: from.width / to.width, scaleY: from.height / to.height,
    }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .43, ease: "power3.inOut", onComplete: cleanup });
    return () => { motion.kill(); cleanup(); };
  }, [selected]);

  function close() {
    dialog.current.close();
    setSelected(null);
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <div className="course-mosaic" ref={stage} data-running={visible && !paused && !selected}>
      <div className="course-mosaic-window" {...swipe} role="group" tabIndex={0}
        aria-label={paused ? "Technology showcase. Press Space to resume motion." : "Technology showcase. Press Space to pause motion."}
        onClick={(event) => { if (!event.target.closest("button")) setPaused((value) => reducedMotion() || !value); }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || ![" ", "Enter"].includes(event.key)) return;
          event.preventDefault();
          setPaused((value) => reducedMotion() || !value);
        }}>
        {columns.map((tiles, column) => (
          <div className="course-mosaic-lane" key={tiles[0].day}>
            <div className="course-mosaic-track" style={{ "--loop-delay": `${-column * 3.7}s` }}>
              {[0, 1].map((copy) => (
                <div className="course-mosaic-group" key={copy} aria-hidden={copy ? "true" : undefined}>
                  {tiles.map((item, i) => {
                    const session = COURSE_SCHEDULE[item.day - 1];
                    const tile = { ...item, session, title: item.title || session.title, image: item.image || sessionImage(item.day) };
                    return (
                      <button className="course-mosaic-tile" type="button" key={i}
                        tabIndex={copy ? -1 : 0} aria-haspopup="dialog" aria-label={tile.title}
                        onClick={(event) => {
                          opener.current = event.currentTarget;
                          setSelected(tile);
                        }}>
                        <img src={tile.image} width="640" height="428" alt=""
                          loading="lazy" decoding="async" draggable="false" />
                        <span>{tile.title}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <dialog className="course-mosaic-dialog" ref={dialog} aria-labelledby="course-mosaic-title"
          onCancel={(event) => { event.preventDefault(); close(); }}
          onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div className="course-mosaic-info">
            <img ref={art} src={selected.image} alt="" width="640" height="428" />
            <div>
              <button className="phase-icon course-mosaic-close" type="button" autoFocus
                aria-label="Close technology card" onClick={close}><X /></button>
              <h3 id="course-mosaic-title">{selected.title}</h3>
              <p>{selected.session.outcome}</p>
              <button type="button" className="secondary btn-sm" onClick={() => {
                close();
                onOpenPlan(selected.day);
              }}>View Day {selected.day} syllabus <ArrowUpRight size={16} /></button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
