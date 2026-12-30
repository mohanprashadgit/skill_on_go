import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSwipe } from "./phaseMotion";
import { morphLayout } from "./showcaseMotion";
import "./showcase.css";
import {
  Timer, Palette, Clipboard, Link, ChartPie, Save, Gauge, Star, MousePointer2, CheckCircle,
  Sparkles,
  ExternalLink,
  X,
  Gamepad,
  Gamepad2,
  Heart,
  PawPrint,
  ContactRound,
  Wallet,
  Trophy,
  ArrowUpRight, ArrowLeft, ArrowRight,
} from "lucide-react";
import { useSectionReveal, wrapIndex } from "./phaseMotion";




const projectLabels = {
  "technova-2027": ["TECHNOVA 2027", "College Symposium"],
  "digital-card": ["Personal Digital Business Card", "Digital Portfolio"],
  "expense-tracker": ["Smart Expense Tracker", "Finance Application"],
  "pet-simulator": ["PixelPaws", "Virtual Pet Simulator"],
  "arcade-game": ["Star Catcher", "Mini Arcade Game"],
};

export const SAMPLES = [
  {
    id: "technova-2027",
    badge: "Day 1 Live Demo",
    color: "ach-violet",
    Icon: Trophy,
    tools: ["antigravity"],
    title: "TECHNOVA 2027 — College Symposium",
    url: "./samples/technova-2027/index.html",
    desc: "Responsive college symposium site with live countdown timer, ₹299 event cards, instant Black & Gold theme switch, and validated registration form.",
    outcome: "Build a responsive event landing page with a countdown, theme toggle, and validated form.",
    promptHint: "Built from the Day 1 Live Demo + iterative follow-up prompts.",
  },
  {
    id: "digital-card",
    badge: "Day 1 Hands-On Project",
    color: "ach-sky",
    Icon: ContactRound,
    tools: ["antigravity"],
    title: "Personal Digital Business Card",
    url: "./samples/digital-card/index.html",
    desc: "Clean blue & white personal identity card with skills badges, GitHub/LinkedIn links, one-click email copy, and working Dark/Light mode.",
    outcome: "Build a responsive profile with social links, clipboard actions, and a theme toggle.",
    promptHint: "Every beginner builds and customizes this in Session 1.",
  },
  {
    id: "expense-tracker",
    badge: "Days 3–6 Capstone",
    color: "ach-emerald",
    Icon: Wallet,
    tools: ["supabase", "vercel"],
    title: "Smart Expense Tracker App",
    url: "./samples/expense-tracker/index.html",
    desc: "Interactive income & expense tracker with live balance, ₹10,000 monthly budget alert bar, category tags, and persistent storage.",
    outcome: "Track transactions, calculate balances, and persist changes between visits.",
    promptHint: "Upgraded with Supabase DB, user login & Vercel deploy during the cohort.",
  },
  {
    id: "pet-simulator",
    badge: "Fun Interactive App",
    color: "ach-amber",
    Icon: PawPrint,
    tools: ["antigravity"],
    title: "PixelPaws — Virtual Pet Simulator",
    url: "./samples/pet-simulator/index.html",
    desc: "Adopt a virtual pet (🐶 🐱 🦊 🐼), feed, play, nap, cuddle, level up XP, and watch live Hunger, Happiness & Energy meters react in real time.",
    outcome: "Connect user actions to changing state, progress meters, and feedback.",
    promptHint: "Shows how fast you can turn creative ideas into lively interactive apps.",
  },
  {
    id: "arcade-game",
    badge: "Playable Mini Game",
    color: "ach-rose",
    Icon: Gamepad,
    tools: ["antigravity"],
    title: "Star Catcher — Mini Arcade Game",
    url: "./samples/arcade-game/index.html",
    desc: "Playable HTML5 Canvas arcade game with mouse, touch & keyboard controls, falling stars, meteor hazards, lives, and saved high score.",
    outcome: "Build a Canvas game loop with collision detection, input controls, and persistent scores.",
    promptHint: "Proof that with Vibe Coding you can even build playable browser games!",
  },
];

const projectFeatures = [
  [[Timer, "Live countdown"], [Palette, "Theme switch"], [CheckCircle, "Validated registration"]],
  [[Link, "Social links"], [Clipboard, "Email copy"], [Palette, "Dark / light mode"]],
  [[ChartPie, "Live balance"], [Gauge, "Budget alerts"], [Save, "Persistent storage"]],
  [[Heart, "Pet care"], [Star, "XP levels"], [Gauge, "Live pet meters"]],
  [[MousePointer2, "Touch & keyboard controls"], [Gamepad2, "Meteor hazards"], [Trophy, "Saved high score"]],
];

export const projectImage = (sample) => `./previews/${sample.id}.webp`;

gsap.registerPlugin(ScrollTrigger);

// Shared tile boundaries in percentages keep the seams aligned as the wall unfolds.
const wallFrames = [
  [[0,0,30,58],[0,58,30,42],[30,0,36,100],[66,0,34,50],[66,50,34,50]],
  [[-32,0,32,58],[-32,58,32,42],[0,0,36,100],[36,0,64,50],[36,50,64,50]],
  [[-64,0,32,58],[-64,58,32,42],[-32,0,32,100],[0,0,100,50],[0,50,100,50]],
  [[-64,0,32,58],[-64,58,32,42],[-32,0,32,100],[0,-50,100,50],[0,0,100,100]],
  [[100,0,38,58],[100,58,38,42],[138,0,36,100],[0,-50,100,50],[0,0,100,100]],
  [[0,0,58,46],[0,46,58,54],[58,0,42,100],[-100,-50,100,50],[-100,0,100,100]],
];

const projectTitles = [
  ["TECHNOVA 2027", "College Symposium", -84, 0],
  ["Digital Business Card", "Personal Digital Portfolio", 84, 0],
  ["Smart Expense Tracker", "Finance Application", 0, 84],
  ["PixelPaws", "Virtual Pet Simulator", -68, 60],
  ["Star Catcher", "Mini Arcade Game", 0, 64],
];

function ProjectTitle({ index }) {
  const sample = SAMPLES[index];
  const [title, category] = projectTitles[index];
  return (
    <>
      <div className="project-category"><sample.Icon size={17} aria-hidden="true" />{category}</div>
      <h3 className="project-headline" aria-label={sample.title}>
        {title.split(" ").map((word, position, words) => (
          <React.Fragment key={word}>
            {position > 0 && " "}
            <span className="project-word-mask" aria-hidden="true">
              <span className="project-word">{word}{position === words.length - 1 && <span>.</span>}</span>
            </span>
          </React.Fragment>
        ))}
      </h3>
      <p className="project-summary">{sample.desc}</p>
    </>
  );
}

function revealTitle(timeline, panel, index, start, duration) {
  const [, , x, y] = projectTitles[index];
  const mobile = matchMedia("(max-width:700px)").matches;
  const [category, heading, summary] = panel.children;
  timeline.fromTo(category, { opacity: 0, y: 12 }, {
    opacity: 1, y: 0, duration: duration * .46, ease: "power3.out",
  }, start);
  timeline.fromTo(heading, { x: mobile ? 0 : x, y: mobile ? 24 : y, scale: .97 }, {
    x: 0, y: 0, scale: 1, duration: duration * .8, ease: "power3.out",
  }, start + duration * .13);
  timeline.fromTo(heading.querySelectorAll(".project-word"), { yPercent: 105, opacity: 0 }, {
    yPercent: 0, opacity: 1, duration: duration * .72, stagger: duration * .1, ease: "power3.out",
  }, start + duration * .13);
  timeline.fromTo(summary, { opacity: 0, y: 12 }, {
    opacity: 1, y: 0, duration: duration * .44, ease: "power3.out",
  }, start + duration * .56);
}

export default function AchieveShowcase({ onRegister, preview, onPreview, onClosePreview }) {
  const [selected, setSelected] = useState(null);
  const section = useRef(null);
  const dialog = useRef(null);
  const grid = useRef(null);
  const previewScroll = useRef(0);
  const detailClose = useRef(null);
  useSectionReveal(section);

  useEffect(() => {
    if (preview) {
      dialog.current?.showModal();
      window.scrollTo({top: previewScroll.current, behavior: "instant"});
    }
  }, [preview]);

  const runway = useRef(null);
  const wallTitles = useRef(null);
  const manualTitle = useRef(null);
  const titleTransition = useRef(null);
  const leavingTitle = useRef(null);
  const mobileWallScroll = useRef(null);
  useLayoutEffect(() => () => {
    titleTransition.current?.kill();
    leavingTitle.current?.remove();
  }, []);

  useLayoutEffect(() => {
    if (selected) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion:no-preference)", () => {
      const cards = [...grid.current.children];
      const timeline = gsap.timeline({scrollTrigger:{
        trigger:runway.current, start:"top 96px", end:() => "+=" + getComputedStyle(runway.current, "::after").height, scrub:.3,
      }});
      wallFrames.forEach((frame, index) => frame.forEach(([x,y,w,h], tile) => {
        const rect = {left:x+"%",top:y+"%",width:`calc(${w}% - 6px)`,height:`calc(${h}% - 6px)`};
        if (!index) timeline.set(cards[tile],rect,0);
        else timeline.to(cards[tile],{...rect,duration:1,ease:"power2.inOut"},index-1);
      }));
      const cues = [[3, 1.38, 2.08], [4, 2.48, 4.15]];
      cues.forEach(([index, enter, exit], cue) => {
        const panel = wallTitles.current.children[cue];
        const card = cards[index];
        timeline.set(panel, { visibility: "visible" }, enter);
        timeline.to(card, { "--wall-caption-opacity": 0, duration: .18 }, enter);
        timeline.set(card, { attr: { "data-wall-featured": "true" } }, enter + .18);
        revealTitle(timeline, panel, index, enter, .54);
        timeline.to(panel, { autoAlpha: 0, y: -32, duration: .22, ease: "power2.in" }, exit);
        timeline.set(card, { attr: { "data-wall-featured": "false" } }, exit);
        timeline.to(card, { "--wall-caption-opacity": 1, duration: .18 }, exit);
      });
      const observer = new IntersectionObserver(() => ScrollTrigger.refresh());
      observer.observe(runway.current);
      return () => observer.disconnect();
    });
    return () => media.revert();
  }, [selected]);

  const swipe = useSwipe(direction => stepProject(direction));

  function selectProject(sample, restoreFocus = false) {
    const onMobileWall = matchMedia("(max-width:959px) and (prefers-reduced-motion:no-preference)").matches;
    const top = runway.current.getBoundingClientRect().top;
    if (onMobileWall && !selected && sample && top < 96) {
      mobileWallScroll.current = window.scrollY;
      window.scrollTo({top:window.scrollY + top - 96, behavior:"instant"});
    }
    titleTransition.current?.kill();
    leavingTitle.current?.remove();
    leavingTitle.current = null;
    const animate = matchMedia("(prefers-reduced-motion:no-preference)").matches;
    const outgoing = manualTitle.current;
    if (animate && outgoing && sample !== selected) {
      const bounds = outgoing.getBoundingClientRect();
      const sticky = grid.current.parentElement;
      const origin = sticky.getBoundingClientRect();
      const copy = outgoing.cloneNode(true);
      copy.classList.add("project-title-leaving");
      copy.setAttribute("aria-hidden", "true");
      Object.assign(copy.style, {
        left: `${bounds.left - origin.left}px`,
        top: `${bounds.top - origin.top}px`,
        width: `${bounds.width}px`,
      });
      sticky.append(copy);
      leavingTitle.current = copy;
    }
    morphLayout(grid.current, ".project-card, .project-art", () => setSelected(sample), .56);
    if (animate && sample !== selected) {
      const previous = leavingTitle.current;
      const transition = gsap.timeline();
      titleTransition.current = transition;
      if (previous) {
        transition.to(previous, { opacity: 0, y: -30, duration: .16, ease: "power2.in" });
        transition.call(() => {
          previous.remove();
          leavingTitle.current = null;
        });
      }
      if (manualTitle.current) {
        revealTitle(transition, manualTitle.current, SAMPLES.indexOf(sample), previous ? .16 : .06, .46);
      }
    }
    if (!sample && mobileWallScroll.current !== null) {
      if (onMobileWall) window.scrollTo({top:mobileWallScroll.current, behavior:"instant"});
      mobileWallScroll.current = null;
    }
    if (restoreFocus) detailClose.current?.focus({preventScroll:true});
    if (!sample && selected) grid.current.querySelector(`[data-project="${selected.id}"]`)?.focus({preventScroll:true});
  }

  function stepProject(direction) {
    const current = selected ? SAMPLES.indexOf(selected) : direction > 0 ? -1 : 0;
    selectProject(SAMPLES[wrapIndex(current + direction, SAMPLES.length)]);
  }

  return (
    <section className="achieve-band phase-section" id="achieve" ref={section}>
      <div className="wrap section">
        <div className="heading">
          <div>
            <small className="pill-label">
              <Sparkles size={14} /> What You Can Achieve
            </small>
            <h2 style={{ marginTop: 10 }}>
              Real Apps &amp; Games <span>You Can Build Yourself</span>
            </h2>
            <p style={{ maxWidth: 660, marginTop: 10 }}>
              These are real, working static sample sites built from the exact prompts and techniques
              taught in <strong>Vibe Coding</strong>. Click any card to test it live right here!
            </p>
          </div>
          <button className="primary btn-glow" onClick={onRegister}>
            Learn to Build These <ArrowUpRight />
          </button>
        </div>

        <div className="project-runway" ref={runway}><div className="project-sticky"><div className="bento-controls" aria-label="Browse projects">
          <button type="button" className="phase-icon" aria-label="Previous project" onClick={() => stepProject(-1)}><ArrowLeft /></button>
          <span className="phase-mono" aria-live="polite">
            {selected ? `${SAMPLES.indexOf(selected) + 1} / ${SAMPLES.length}` : `${SAMPLES.length} projects`}
          </span>
          <button type="button" className="phase-icon" aria-label="Next project" onClick={() => stepProject(1)}><ArrowRight /></button>
        </div>
        <div ref={grid} className="project-exhibit" data-open={Boolean(selected)} {...swipe}>
          {SAMPLES.map((sample, index) => {
            const expanded = sample === selected;
            return (
              <article key={sample.id} className="project-card" data-project-art={sample.id} data-active={expanded}
                data-reverse={index % 2 === 1} onKeyDown={event => {
                  if (event.key === "Escape" && expanded) selectProject(null);
                }}>
                <div className="project-art">
                  {["landscape", "wide", "square", "portrait"].map(format =>
                    <img key={format} data-format={format}
                      src={`./images/projects/${sample.id}-light-${format}.webp`}
                      width="1200" height="750" alt="" decoding="async" />)}
                </div>
                {expanded ? <div className="project-description">
                  <button className="phase-icon bento-close" ref={detailClose} aria-label="Close project details"
                    onClick={() => selectProject(null)}><X /></button>
                  <div className="project-title" ref={manualTitle}><ProjectTitle index={index} /></div>
                  <ul>{projectFeatures[index].map(([Icon, label]) =>
                    <li key={label}><Icon size={15} aria-hidden="true" />{label}</li>)}</ul>
                </div> : <button type="button" className="project-choice" data-project={sample.id}
                  aria-label={sample.title} aria-expanded={false} onClick={() => selectProject(sample, true)}>
                  <sample.Icon aria-hidden="true" />
                  <span className="project-caption"><strong>{projectLabels[sample.id][0]}</strong>
                    <small>{projectLabels[sample.id][1]}</small></span>
                </button>}
              </article>
            );
          })}
        </div>
        {!selected && <div className="project-wall-titles" ref={wallTitles}>
          {[3, 4].map(index => (
            <div className="project-title project-wall-title" key={index}><ProjectTitle index={index} /></div>
          ))}
        </div>}
      </div>
      </div></div>
      {preview ? (
        <dialog ref={dialog} className="modal-box preview-modal project-preview"
          aria-labelledby="project-preview-title"
          onClose={() => {
            onClosePreview();
            window.scrollTo({top: previewScroll.current, behavior: "instant"});
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.current.close();
          }}
        >
            <div className="preview-bar">
              <div>
                <em className="badge-accent">{preview.badge}</em>{" "}
                <strong id="project-preview-title">{preview.title}</strong>
              </div>
              <div className="preview-bar-actions">
                <a
                  href={preview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="secondary btn-sm"
                >
                  Open in New Tab <ExternalLink size={14} />
                </a>
                <button
                  className="secondary btn-sm"
                  aria-label="Close preview"
                  onClick={() => dialog.current.close()}
                >
                  <X size={16} /> Close
                </button>
              </div>
            </div>
            <iframe
              src={preview.url}
              title={preview.title}
              className="preview-frame"
            />
        </dialog>
      ) : null}
    </section>
  );
}

