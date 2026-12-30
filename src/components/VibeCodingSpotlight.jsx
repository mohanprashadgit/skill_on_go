import React, { useEffect, useRef, useState } from "react";
import { Calendar, Clock, Video, Check, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Flame } from "lucide-react";
import { COURSE_SCHEDULE } from "../data/vibeCodingPlan";
import { ToolMark } from "./ToolMark";
import CourseMosaic, { sessionImage } from "./CourseMosaic";
import "./session-calendar.css";
import "./showcase.css";

const sessionTools = ["antigravity", "tailwindcss", "react", "supabase", "supabase", "github", "flutter"];
import { reducedMotion, useSectionReveal, useSwipe, wrapIndex } from "./phaseMotion";



function SessionDeck({ dates, onOpenPlan }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [visible, setVisible] = useState(false);
  const deck = useRef(null);
  const select = setActive;
  const day = COURSE_SCHEDULE[active];
  const step = (direction) => select(wrapIndex(active + direction, COURSE_SCHEDULE.length));
  const navigate = (direction) => { setPlaying(false); step(direction); };
  const swipe = useSwipe(navigate);

  useSectionReveal(deck);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(deck.current);
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", stop);
    };
  }, []);

  useEffect(() => {
    if (!visible || !playing) return;
    const timer = setInterval(() => {
      if (!document.hidden && !deck.current.matches(":has(:focus-visible)")) step(1);
    }, 2000);
    return () => clearInterval(timer);
  }, [visible, playing, active]);

  return (
    <div className="spot-schedule session-deck" ref={deck} onKeyDown={(event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      setPlaying(false);
      const next = wrapIndex(active + (event.key === "ArrowRight" ? 1 : -1), COURSE_SCHEDULE.length);
      select(next);
      deck.current.querySelectorAll(".session-picker button")[next].focus();
    }}>
      <div className="session-top">
        <div>
          <div className="live-indicator"><span className="pulse-dot" /> 10.5 Hours Live + 10 Bonus Videos</div>
          <h3>Live Session Calendar</h3>
        </div>
        <div className="session-controls">
          <button type="button" className="phase-icon" aria-label="Previous session" onClick={() => navigate(-1)}><ArrowLeft /></button>
          <button type="button" className="phase-icon" aria-label="Next session" onClick={() => navigate(1)}><ArrowRight /></button>
        </div>
      </div>
      <p className="muted-sm">Saturday 6:00 – 7:30 PM &amp; Sunday 2:00 – 3:30 PM IST (Online)</p>
      <div className="calendar-spread" {...swipe}>
        <button type="button" className="calendar-reel motion-surface"
          aria-label={playing ? "Pause session carousel" : "Resume session carousel"}
          onClick={() => setPlaying((running) => !reducedMotion() && !running)}>
          {COURSE_SCHEDULE.map((session, index) => {
            const offset = wrapIndex(index - active + 3, COURSE_SCHEDULE.length) - 3;
            return <img key={session.day} src={sessionImage(session.day)} alt="" draggable="false"
              style={{ "--offset": offset, "--distance": Math.abs(offset), zIndex: 4 - Math.abs(offset) }} />;
          })}
        </button>
        <div className="calendar-entry" key={day.day} aria-live={playing ? "off" : "polite"}>
          <span className="calendar-dateline"><ToolMark tool={sessionTools[active]} />{dates?.[active] || day.date} · 90 min</span>
          <h4>{day.title}</h4>
          <p>{day.outcome}</p>
          <button className="calendar-syllabus" onClick={() => onOpenPlan(day.day)}>View session syllabus <ArrowUpRight size={16} /></button>
        </div>
      </div>
      <div className="session-picker" aria-label="Select a session" aria-live={playing ? "off" : "polite"}>
        {COURSE_SCHEDULE.map(({ day, date }, index) => (
          <button key={day} aria-label={`Day ${day}, ${dates?.[index] || date}`}
            aria-pressed={index === active} onClick={() => { setPlaying(false); select(index); }}>{day}</button>
        ))}
      </div>
    </div>
  );
}

export default function VibeCodingSpotlight({ course, onRegister, onOpenPlan }) {
  if (!course) return null;
  const seatsLeft = Math.max(0, (course.seatsTotal || 30) - (course.seatsFilled || 0));
  const basePrice = course.price || 4199;
  const originalPrice = course.originalPrice || 7999;

  return (
    <section className="phase-section course-band" id="vibe-coding">
      <div className="wrap section">
      <div className="spotlight">
        <div className="spot-main">
          <div className="offer-pill">
            <Flame size={15} /> Limited Time Offer • Starts {course.startDate}
          </div>
          <h2>{course.title}</h2>
          <p>{course.summary}</p>

          <div className="price-hero-box">
            <div className="price-line">
              <span className="price-now">₹{basePrice.toLocaleString("en-IN")}</span>
              <span className="price-slash">₹{originalPrice.toLocaleString("en-IN")}</span>
              <span className="price-save">SAVE 47%</span>
            </div>
            <span className="gst-note">*Excluding 18% GST (added at payment checkout) • ₹0 extra tool cost</span>
          </div>

          <div className="spot-meta">
            <span>
              <Video size={16} /> {course.mode}
            </span>
            <span>
              <Clock size={16} /> {course.schedule}
            </span>
            <span>
              <Calendar size={16} /> 7 Live Sessions • {seatsLeft} seats left
            </span>
          </div>

          <div className="spot-outcomes">
            {(course.outcomes || []).map((o) => (
              <div className="item" key={o}>
                <Check size={16} /> {o}
              </div>
            ))}
          </div>

          <div className="actions" style={{ marginTop: 22 }}>
            <button className="primary btn-glow" onClick={() => onRegister(course)}>
              Reserve Seat — ₹{basePrice.toLocaleString("en-IN")} + GST <ArrowUpRight />
            </button>
            <button className="secondary spot-plan-btn" onClick={onOpenPlan}>
              <BookOpen size={17} /> View Full Course Plan
            </button>
          </div>
        </div>

        <CourseMosaic onOpenPlan={onOpenPlan} />
      </div>
      <SessionDeck dates={course.sessionDates} onOpenPlan={onOpenPlan} />
      </div>
    </section>
  );
}
