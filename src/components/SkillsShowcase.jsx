import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Layers,
  MessageSquareCode,
  Layout,
  Database,
  ShieldCheck,
  Rocket,
  Smartphone,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { TOOL_NAMES, ToolMark } from "./ToolMark";
import { COURSE_SCHEDULE } from "../data/vibeCodingPlan";
import { reducedMotion, useSectionReveal } from "./phaseMotion";

const SKILLS = [
  {
    Icon: Sparkles,
    tag: "Core Workflow",
    title: "AI-Assisted Building with Google Antigravity",
    desc: "Turn plain English ideas into structured, working codebases while reviewing and guiding AI agents like a real engineer.",
  },
  {
    Icon: MessageSquareCode,
    tag: "Prompt Mastery",
    title: "7-Element Prompt Engineering & PRDs",
    desc: "Write crystal-clear Product Requirement Documents and iterative prompts that generate clean, accurate features.",
  },
  {
    Icon: Layout,
    tag: "Frontend UI",
    title: "React.js + Tailwind CSS Interfaces",
    desc: "Craft modern, mobile-responsive portfolios, forms, charts, and interactive dashboards from scratch or screenshots.",
  },
  {
    Icon: Database,
    tag: "Backend & SQL",
    title: "Supabase Database Integration",
    desc: "Design relational tables (profiles, transactions, categories, budgets) and wire persistent live CRUD operations.",
  },
  {
    Icon: ShieldCheck,
    tag: "Multi-User Apps",
    title: "Authentication & Row-Level Security",
    desc: "Implement sign-up, login, protected dashboards, and verified per-user data isolation for real-world apps.",
  },
  {
    Icon: Rocket,
    tag: "Ship to Public",
    title: "AI Debugging, Git, GitHub & Vercel",
    desc: "Squash console & build errors with AI, push clean GitHub repos, and deploy live public URLs anyone can use.",
  },
  {
    Icon: Smartphone,
    tag: "Day 7 Bonus",
    title: "Flutter Mobile App Prototyping",
    desc: "Convert your web app idea into a cross-platform Flutter mobile prototype and see how Android APKs are built.",
  },
];

const ORBIT_TOOLS = [
  ["antigravity", 0], ["react", 2], ["tailwindcss", 2], ["supabase", 3],
  ["git", 5], ["github", 5], ["vercel", 5], ["flutter", 6],
];
const SKILL_DAYS = [1, 2, 2, 4, 5, 6, 7];
const SKILL_TOOLS = ["antigravity", "antigravity", "react", "supabase", "supabase", "github", "flutter"];
const SKILL_PHOTOS = [["ai", 0], ["tools", 1], ["frontend", 2], ["database", 3], ["backend", 4], ["cloud", 5]];

function photoStep(track) {
  const [first, second] = track.children;
  return second.offsetLeft - first.offsetLeft;
}

function ToolOrbit({ select, playing, activeTool }) {
  const orbit = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(orbit.current);
    return () => observer.disconnect();
  }, []);

  function finish(event) {
    if (drag.current?.id !== event.pointerId) return;
    suppressClick.current = drag.current.moved;
    drag.current = null;
  }

  return <div className="skill-orbit" ref={orbit} data-running={playing && visible}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick.current = false;
      drag.current = { id: event.pointerId, x: event.clientX, moved: false };
    }}
    onPointerMove={event => {
      const state = drag.current;
      if (state?.id !== event.pointerId) return;
      const dx = event.clientX - state.x;
      if (!state.moved && Math.abs(dx) < 7) return;
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      for (const motion of orbit.current.getAnimations({ subtree: true })) {
        if (motion.animationName === "skill-orbit-lap") motion.currentTime += dx * 35;
      }
      state.x = event.clientX;
    }}
    onPointerUp={finish} onPointerCancel={finish}
    onPointerLeave={event => { if (!drag.current?.moved) finish(event); }}
    onClickCapture={event => { if (suppressClick.current) event.stopPropagation(); }}>
    {ORBIT_TOOLS.map(([tool, skill], index) =>
      <button key={tool} type="button" className="tool-button" style={{ "--slot": index }}
        aria-label={TOOL_NAMES[tool]} aria-pressed={tool === activeTool} onClick={() => select(skill, tool)}>
        <ToolMark tool={tool} label />
      </button>)}
  </div>;
}

export default function SkillsShowcase({ onOpenPlan, onRegister }) {
  const [active, setActive] = useState(0);
  const [tool, setTool] = useState(SKILL_TOOLS[0]);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const section = useRef(null);
  const gallery = useRef(null);
  const { Icon, title, desc } = SKILLS[active];
  const session = COURSE_SCHEDULE[SKILL_DAYS[active] - 1];
  const select = (skill, technology = SKILL_TOOLS[skill]) => {
    setActive(skill);
    setTool(technology);
  };
  function moveGallery(direction) {
    const track = gallery.current;
    track.scrollBy({ left: direction * photoStep(track), behavior: reducedMotion() ? "instant" : "smooth" });
  }
  useEffect(() => {
    const track = gallery.current;
    let settleTimer;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: .5 });
    observer.observe(track);

    function syncSkill() {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        const index = Math.round(track.scrollLeft / photoStep(track));
        const skill = SKILL_PHOTOS[index]?.[1];
        if (skill === undefined) return;
        setActive(skill);
        setTool(SKILL_TOOLS[skill]);
      }, 100);
    }

    track.addEventListener("scroll", syncSkill, { passive: true });
    const timer = playing ? setInterval(() => {
      if (!visible || document.hidden || reducedMotion() || track.parentElement.matches(":has(:focus-visible)")) return;
      const step = photoStep(track);
      const index = Math.round(track.scrollLeft / step);
      const next = (index + 1) % SKILL_PHOTOS.length;
      track.scrollTo({ left: next * step, behavior: next === 0 ? "instant" : "smooth" });
    }, 2000) : undefined;

    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", syncSkill);
      clearTimeout(settleTimer);
      clearInterval(timer);
    };
  }, [playing]);
  useSectionReveal(section);

  return (
    <section className="skills-band phase-section" id="skills" ref={section}>
      <div className="wrap section">
        <div className="heading">
          <div>
            <small className="pill-label">What You Will Master</small>
            <h2 style={{ marginTop: 10 }}>
              One Live Cohort. <span>7 High-Demand Skills.</span>
            </h2>
            <p style={{ maxWidth: 640, marginTop: 10 }}>
              We focus 100% on one practical, project-driven journey—so by learning{" "}
              <strong>Vibe Coding</strong>, you walk away with the complete modern builder toolkit.
            </p>
          </div>
          <div className="actions">
            <button className="secondary" onClick={onOpenPlan}>
              Explore 7-Day Syllabus
            </button>
            <button className="primary" onClick={onRegister}>
              Enroll Now <ArrowUpRight />
            </button>
          </div>
        </div>

        <div className="skill-lab">
          <div className="skill-photo-carousel">
            <button type="button" className="phase-icon" aria-label="Previous skill photo" onClick={() => moveGallery(-1)}>
              <ArrowLeft />
            </button>
            <div className="category-art" role="group" aria-label="Explore skills" ref={gallery}>
              {SKILL_PHOTOS.map(([name, skill]) => (
                <button key={name} type="button" aria-label={SKILLS[skill].title} aria-pressed={active === skill}
                  aria-description={active === skill && !reducedMotion() ? (playing ? "Pause motion" : "Resume motion") : undefined}
                  onClick={(event) => {
                    setPlaying((running) => !reducedMotion() && active === skill && !running);
                    select(skill);
                    const track = gallery.current;
                    const card = event.currentTarget;
                    track.scrollTo({
                      left: card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2,
                      behavior: reducedMotion() ? "instant" : "smooth",
                    });
                  }}>
                  <img loading="lazy" src={`./images/skills/${name}.webp`} alt="" />
                  <span>{SKILLS[skill].tag}</span>
                </button>
              ))}
            </div>
            <button type="button" className="phase-icon" aria-label="Next skill photo" onClick={() => moveGallery(1)}>
              <ArrowRight />
            </button>
          </div>
          <div className="skill-orbit-stage">
          <div className="skill-orbit-hub"><Layers strokeWidth={2.7} aria-hidden="true" /><strong>SkillOnGo</strong></div>
          <ToolOrbit select={(skill, technology) => {
            setPlaying((running) => !reducedMotion() && technology === tool && !running);
            select(skill, technology);
          }} activeTool={tool} playing={playing} />
          <div className="skill-detail">
            <div className="skill-picker" aria-label="Select a skill">
              {SKILLS.map(({ tag }, index) => (
                <button key={tag} aria-pressed={index === active}
                  onClick={() => select(index)}>{tag}</button>
              ))}
            </div>
            <div className="skill-copy" aria-live="polite" key={tool + title}>
              <ToolMark tool={tool} label />
              <h3>{title}</h3>
              <p>{desc}</p>
              <p className="skill-project">{session.project}</p>
              <button type="button" className="secondary btn-sm" onClick={() => onOpenPlan(session.day)}>View Day {session.day} <ArrowUpRight size={14} /></button>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
