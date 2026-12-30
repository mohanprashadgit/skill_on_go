import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion, useSwipe, wrapIndex } from "./phaseMotion";
import { ToolMark } from "./ToolMark";
import "./project-fan.css";

gsap.registerPlugin(ScrollTrigger);
const cards = [
  {
    image: "assistant-interface", title: "AI coding assistant", day: 1,
    tools: ["antigravity"],
    description: "Use a coding agent to turn a brief into a page, then review its changes.",
    learn: "Prompt, test and improve generated code.",
    example: "TECHNOVA 2027 event website",
  },
  {
    image: "responsive-react", title: "Responsive React websites", day: 2,
    tools: ["react", "tailwindcss"],
    description: "Build a portfolio that adapts its layout and navigation to any screen.",
    learn: "Compose React pages and style responsive layouts.",
    example: "Professional portfolio website",
  },
  {
    image: "supabase-backend", title: "Backend and databases", day: 4,
    tools: ["supabase", "react"],
    description: "Connect a React app to Supabase PostgreSQL so transactions persist.",
    learn: "Design tables, configure access and persist data.",
    example: "Database-connected Smart Expense Tracker",
  },
  {
    image: "flutter-prototype", title: "Flutter app prototyping", day: 7,
    tools: ["flutter", "antigravity"],
    description: "Build a Flutter expense prototype and run it on Android.",
    learn: "Use Flutter widgets and bottom navigation.",
    example: "Mobile Expense Tracker prototype",
  },
  {
    image: "cloud-deployment", title: "GitHub and Vercel deployment", day: 6,
    tools: ["github", "vercel", "git"], marks: ["github", "vercel"],
    description: "Track code changes and publish the app from GitHub to Vercel.",
    learn: "Push commits and configure production variables.",
    example: "Smart Expense Tracker with a public URL",
  },
  {
    image: "application-dashboard", title: "Application dashboards", day: 3,
    tools: ["react", "tailwindcss"],
    description: "Build a dashboard that updates totals and charts as transactions change.",
    learn: "Work with state, forms, filters and expense charts.",
    example: "Smart Expense Tracker dashboard",
  },
  {
    image: "browser-game", title: "Interactive browser games", day: 3,
    tools: ["react", "antigravity"], marks: [],
    description: "See how input and state work in Star Catcher, a separate Canvas demo.",
    learn: "Practice events and state in the Day 3 React app.",
    example: "Star Catcher arcade demo",
  },
];

const imageUrl = (card) => `./images/hero/${card.image}.webp`;

function morphImage(panel, image, from, to, fromRadius, toRadius, onComplete) {
  const proxy = image.cloneNode();
  proxy.className = "fan-morph";
  Object.assign(proxy.style, {
    left: `${to.left}px`, top: `${to.top}px`,
    width: `${to.width}px`, height: `${to.height}px`,
  });
  panel.append(proxy);
  image.style.visibility = "hidden";
  const cleanup = () => {
    proxy.remove();
    image.style.removeProperty("visibility");
  };
  const tween = gsap.fromTo(proxy, {
    x: from.left - to.left, y: from.top - to.top,
    scaleX: from.width / to.width, scaleY: from.height / to.height,
    borderRadius: fromRadius,
  }, {
    x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: toRadius,
    duration: .4, ease: "power3.inOut", onComplete: () => {
      cleanup();
      onComplete?.();
    },
  });
  return () => { tween.kill(); cleanup(); };
}

export default function ProjectFan({ onOpenPlan }) {
  const [active, setActive] = useState(0);
  const [detail, setDetail] = useState(null);
  const dialog = useRef(null);
  const detailArt = useRef(null);
  const opener = useRef(null);
  const pending = useRef(null);
  const morphCleanup = useRef(null);
  const cardRefs = useRef([]);
  const stageRef = useRef(null);
  const selected = detail === null ? null : cards[detail];

  function cancelPending() {
    pending.current?.kill();
    pending.current = null;
  }

  function step(direction) {
    cancelPending();
    setActive((index) => wrapIndex(index + direction, cards.length));
  }

  const swipe = useSwipe(step);

  useEffect(() => () => pending.current?.kill(), []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const media = gsap.matchMedia();
    media.add({
      wide: "(min-width: 701px)",
      narrow: "(max-width: 700px)",
      motion: "(prefers-reduced-motion: no-preference)",
    }, ({ conditions }) => {
      if (!conditions.motion) return;
      const wide = conditions.wide;
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage,
          start: "top 44%",
          end: "bottom 13%",
          scrub: .28,
        },
      })
        .to(stage, {
          "--spread": wide ? .62 : .78,
          "--scroll-slope": wide ? "14%" : "7%",
          "--scroll-rotation": wide ? "5deg" : "2.5deg",
          "--scroll-shift": wide ? "5%" : "1.5%",
          "--scroll-rise": wide ? "-5%" : "-3%",
          duration: .54,
        })
        .to(stage, {
          "--spread": wide ? .28 : .58,
          "--scroll-slope": wide ? "23%" : "10%",
          "--scroll-rotation": wide ? "9deg" : "4deg",
          "--scroll-shift": wide ? "12%" : "3%",
          "--scroll-rise": wide ? "-12%" : "-5%",
          duration: .46,
        });
    });
    return () => media.revert();
  }, []);

  useLayoutEffect(() => {
    if (detail === null) return;
    const panel = dialog.current;
    const target = detailArt.current;
    const source = cardRefs.current[detail];
    const from = source.getBoundingClientRect();
    panel.showModal();

    if (reducedMotion() || !from.width || !from.height) return;
    morphCleanup.current = morphImage(panel, target, from, target.getBoundingClientRect(),
      getComputedStyle(source).borderTopLeftRadius, "14px");
    return () => {
      morphCleanup.current?.();
      morphCleanup.current = null;
    };
  }, [detail]);

  function openCard(index, button) {
    cancelPending();
    opener.current = button;
    setActive(index);

    if (index === active || reducedMotion()) {
      setDetail(index);
      return;
    }

    pending.current = gsap.delayedCall(.36, () => {
      pending.current = null;
      setDetail(index);
    });
  }

  function closeCard(restoreFocus = true) {
    const panel = dialog.current;
    if (panel.dataset.closing) return;
    const finish = () => {
      panel.close();
      setDetail(null);
      if (restoreFocus) opener.current?.focus({ preventScroll: true });
    };
    const source = cardRefs.current[detail];
    if (!restoreFocus || reducedMotion() || !source) {
      finish();
      return;
    }

    panel.dataset.closing = "true";
    morphCleanup.current?.();
    morphCleanup.current = morphImage(panel, detailArt.current, detailArt.current.getBoundingClientRect(),
      source.getBoundingClientRect(), "14px", getComputedStyle(source).borderTopLeftRadius, finish);
  }

  return (
    <div className="project-fan" role="region" aria-label="AI and software development carousel">
      <div className="fan-stage" ref={stageRef} {...swipe}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          const direction = event.key === "ArrowRight" ? 1 : -1;
          step(direction);
          const next = wrapIndex(active + direction, cards.length);
          cardRefs.current[next]?.focus({ preventScroll: true });
        }}
        onPointerMove={(event) => {
          swipe.onPointerMove(event);
          if (event.pointerType !== "mouse" || reducedMotion()) return;
          const stage = event.currentTarget;
          const area = stage.getBoundingClientRect();
          stage.style.setProperty("--fan-x", `${(event.clientX - area.left - area.width / 2) / 34}deg`);
          stage.style.setProperty("--fan-y", `${(area.height / 2 - event.clientY + area.top) / 42}deg`);
        }}
        onPointerLeave={({ currentTarget }) => {
          currentTarget.style.removeProperty("--fan-x");
          currentTarget.style.removeProperty("--fan-y");
        }}
      >
        <div className="fan-deck">
          {cards.map((card, index) => {
            const offset = wrapIndex(index - active + 3, cards.length) - 3;
            return (
              <button key={card.image} type="button" className="fan-card" data-offset={offset}
                ref={(button) => { cardRefs.current[index] = button; }}
                style={{ "--index": index, "--slot": offset, "--distance": Math.abs(offset) }}
                aria-label={card.title} aria-haspopup="dialog"
                aria-current={index === active ? "true" : undefined}
                onClick={(event) => openCard(index, event.currentTarget)}
              >
                <img className="fan-photo" src={imageUrl(card)}
                  width={640} height={704} alt="" draggable="false"
                  fetchPriority={index === 0 ? "high" : "auto"} />
                <span className="fan-card-tools" aria-hidden="true">
                  {(card.marks ?? card.tools.slice(0, 1)).map((tool) => <ToolMark key={tool} tool={tool} />)}
                </span>
                <span className="fan-card-title" aria-hidden="true">{card.title}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="fan-caption">
        <div className="fan-arrows">
          <button type="button" className="phase-icon" aria-label="Previous slide" onClick={() => step(-1)}><ArrowLeft /></button>
          <button type="button" className="phase-icon" aria-label="Next slide" onClick={() => step(1)}><ArrowRight /></button>
        </div>
        <span className="fan-slide-title" aria-live="polite">{cards[active].title}</span>
        <span className="phase-mono">{String(active + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}</span>
      </div>
      {selected && (
        <dialog ref={dialog} className="fan-dialog" aria-labelledby="fan-detail-title"
          aria-describedby="fan-detail-description"
          onCancel={(event) => { event.preventDefault(); closeCard(); }}
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const [first, last] = event.currentTarget.querySelectorAll("button");
            if (event.target !== (event.shiftKey ? first : last)) return;
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }}
          onClick={(event) => { if (event.target === event.currentTarget) closeCard(); }}
        >
          <div className="fan-dialog-panel">
            <img ref={detailArt} className="fan-dialog-art" src={imageUrl(selected)}
              width={640} height={704} alt="" />
            <div className="fan-dialog-copy">
              <button type="button" className="phase-icon fan-dialog-close" aria-label="Close technology details"
                autoFocus onClick={() => closeCard()}><X size={20} /></button>
              <h2 id="fan-detail-title">{selected.title}</h2>
              <div className="fan-dialog-tools" aria-label="Course tools">
                {selected.tools.map((tool) => <ToolMark key={tool} tool={tool} label />)}
              </div>
              <p id="fan-detail-description">{selected.description}</p>
              <dl className="fan-dialog-outcomes">
                <div><dt>You’ll learn</dt><dd>{selected.learn}</dd></div>
                <div><dt>Example</dt><dd>{selected.example}</dd></div>
              </dl>
              <button type="button" className="primary fan-plan-link" onClick={() => {
                if (dialog.current.dataset.closing) return;
                closeCard(false);
                onOpenPlan(selected.day);
                requestAnimationFrame(() => document.querySelector(".plan-modal .close")?.focus());
              }}>View Course Plan <ArrowUpRight size={16} /></button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
