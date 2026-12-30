import React, { useEffect, useRef, useState } from "react";
import { Megaphone, Calendar, CalendarDays, Code2, FileCode2, GraduationCap, Laptop,
  ArrowLeft, ArrowRight } from "lucide-react";
import { reducedMotion, useSwipe, wrapIndex } from "./phaseMotion";

const announcementVisuals = [
  { pattern: /\b(colleges?|campus(?:es)?|bootcamps?)\b/i, image: "campus-bootcamp", Icon: GraduationCap },
  { pattern: /\b(windows|github|installation|setup)\b/i, image: "developer-setup", Icon: Code2 },
  { pattern: /\b(materials|resources|handouts?|cheat sheets?|slides?|code files?)\b/i, image: "course-materials", Icon: FileCode2 },
  { pattern: /\b(batches?|cohorts?|enrollment|enrolment)\b/i, image: "online-cohort", Icon: Laptop },
  { pattern: /\b(classes?|sessions?|schedules?|calendars?|timetables?)\b/i, image: "class-schedule", Icon: CalendarDays },
];

function announcementVisual(update) {
  const label = `${update.title || ""} ${update.badge || ""}`;
  return announcementVisuals.find(({ pattern }) => pattern.test(label)) || { Icon: Megaphone };
}

export default function UpdatesSection({ updates }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const section = useRef(null);
  const count = updates.length;
  const select = (step) => {
    setExpanded(null);
    setPlaying(false);
    setIndex((current) => wrapIndex(current + step, count || 1));
  };
  const swipe = useSwipe(select);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !visible || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden && !section.current.querySelector(".news-stack:has(:focus-visible)")) {
        setIndex((current) => wrapIndex(current + 1, count));
      }
    }, 4600);
    return () => clearInterval(timer);
  }, [playing, visible, count]);
  return (
    <section className="wrap section" id="updates" ref={section}>
      <div className="heading">
        <div>
          <small>
            <Megaphone size={14} /> Latest Announcements
          </small>
          <h2 style={{ marginTop: 8 }}>Updates &amp; Batches</h2>
        </div>
        {count > 1 && <div className="actions">
          <button className="phase-icon" aria-label="Previous update" onClick={() => select(-1)}><ArrowLeft /></button>
          <button className="phase-icon" aria-label="Next update" onClick={() => select(1)}><ArrowRight /></button>
          {updates.map((update, position) => {
            const { Icon } = announcementVisual(update);
            return (
              <button key={update.id} className="news-selector" aria-label={update.title}
                aria-pressed={position === index % count} onClick={() => select(position - index)}>
                <Icon width={44} height={44} aria-hidden="true" />
              </button>
            );
          })}
        </div>}
      </div>
      <div className="news-stack" {...swipe}>
        {updates.map((u, position) => {
          const { image, Icon } = announcementVisual(u);
          const depth = wrapIndex(position - index, count);
          return <article className="update-card" key={u.id} aria-hidden={depth !== 0}
            style={{ "--level": Math.min(depth, 3), opacity: depth > 2 ? 0 : 1 }}>
            <div className="news-copy">
              <div className="row">
                <em className="badge-accent">{u.badge || "Update"}</em>
                <span className="muted-sm">
                  <Calendar size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {u.date}
                </span>
              </div>
              <h3>{u.title}</h3>
              <p id={`update-body-${position}`} className={expanded === u.id ? "news-expanded" : undefined}>{u.body}</p>
              {u.body && <button type="button" className="news-details-toggle"
                aria-expanded={expanded === u.id} aria-controls={`update-body-${position}`}
                tabIndex={depth === 0 ? 0 : -1}
                onClick={() => { setPlaying(false); setExpanded(expanded === u.id ? null : u.id); }}>
                {expanded === u.id ? "Show less" : "Read announcement"}
              </button>}
            </div>
            <button type="button" className="news-art motion-surface" disabled={depth !== 0 || count < 2}
              aria-label={playing ? "Pause announcements carousel" : "Resume announcements carousel"}
              onClick={() => { setExpanded(null); setPlaying((running) => !reducedMotion() && !running); }}>
              {image ? <img src={`./images/updates/${image}.webp`} width="480" height="360"
                alt="" loading="lazy" /> : <Icon />}
              {image === "developer-setup" && /\bgithub\b/i.test(u.title) &&
                <img className="news-github-mark" src="./technology/github.svg"
                  width="28" height="28" alt="" loading="lazy" />}
            </button>
          </article>;
        })}
        {!count && <p>No announcements yet.</p>}
      </div>
    </section>
  );
}
