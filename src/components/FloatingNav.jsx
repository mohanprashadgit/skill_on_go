import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Code2, FolderKanban, GraduationCap, House, Info, LogIn,
  Mail, Menu, Moon, Newspaper, Sun, X } from "lucide-react";
import { flushSync } from "react-dom";
import { reducedMotion } from "./phaseMotion";

const LINKS = [
  ["home", "Home", House],
  ["vibe-coding", "Vibe Coding", BookOpen],
  ["skills", "Skills", Code2],
  ["achieve", "Projects", FolderKanban],
  ["trainer", "Trainer", GraduationCap],
  ["updates", "Updates", Newspaper],
  ["about", "About", Info],
  ["contact", "Contact", Mail],
];

export default function FloatingNav({ brand, onLogin, onEnroll }) {
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("home");
  const [theme, setTheme] = useState(() => localStorage.getItem("skillongo-theme") === "dark" ? "dark" : "light");
  const nav = useRef(null);
  const progress = useRef(null);
  const menuToggle = useRef(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let frame = 0;
    function measure() {
      frame = 0;
      const page = document.documentElement;
      const range = page.scrollHeight - window.innerHeight;
      progress.current.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0})`;
      const line = Math.min(window.innerHeight * 0.35, 240);
      const sections = LINKS.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= line);
      setActive(sections.at(-1)?.[0] || "");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useLayoutEffect(() => {
    const container = nav.current;
    function placeIndicator() {
      const link = container.querySelector('[aria-current="location"]');
      container.style.setProperty("--nav-x", `${link?.offsetLeft || 0}px`);
      container.style.setProperty("--nav-width", `${link?.offsetWidth || 0}px`);
    }
    const observer = new ResizeObserver(placeIndicator);
    observer.observe(container);
    container.querySelectorAll("a").forEach((link) => observer.observe(link));
    document.fonts.ready.then(placeIndicator);
    placeIndicator();
    return () => observer.disconnect();
  }, [active, menu]);

  function toggleTheme(event) {
    const next = theme === "dark" ? "light" : "dark";
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const apply = () => {
      flushSync(() => setTheme(next));
      localStorage.setItem("skillongo-theme", next);
    };
    if (!document.startViewTransition || reducedMotion()) return apply();
    const transition = document.startViewTransition({ update: apply, types: ["theme"] });
    transition.ready.then(() => {
      document.documentElement.animate({
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
      }, { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(() => {});
  }

  return (
    <header className="phase-header" onKeyDown={(event) => {
      if (event.key === "Escape" && menu) {
        setMenu(false);
        menuToggle.current.focus();
      }
    }}>
      <div className="page-progress" ref={progress} aria-hidden="true" />
      <div className="bar phase-nav-bar" onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || reducedMotion()) return;
        const target = event.target.closest("a,button");
        if (!target) return;
        const rect = target.getBoundingClientRect();
        target.style.translate = `${(event.clientX - rect.left - rect.width / 2) * .09}px ${(event.clientY - rect.top - rect.height / 2) * .13}px`;
      }} onPointerOut={(event) => event.target.closest("a,button")?.style.removeProperty("translate")}>
        {brand}
        <nav id="primary-navigation" aria-label="Main navigation" ref={nav} className={menu ? "show" : ""}>
          {LINKS.map(([id, label, Icon]) => (
            <a key={id} href={`#${id}`} aria-label={label} aria-current={active === id ? "location" : undefined}
              onClick={() => setMenu(false)}>
              <Icon aria-hidden="true" /><span className="glass-tab-label"><span>{label}</span></span>
            </a>
          ))}
          <button className="nav-mobile-login" onClick={() => { setMenu(false); onLogin(); }}>
            <LogIn /> Login
          </button>
        </nav>
        <div className="phase-nav-actions">
          <button className="phase-icon" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>
          <button className="phase-login" onClick={onLogin}><LogIn /> Login</button>
          <button ref={menuToggle} className="phase-icon phase-menu" aria-label="Toggle navigation"
            aria-controls="primary-navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
          <button className="primary" onClick={() => { setMenu(false); onEnroll(); }}>
            <span>Enroll<span className="nav-enroll-suffix"> Now</span></span><ArrowUpRight />
          </button>
        </div>
      </div>
    </header>
  );
}
