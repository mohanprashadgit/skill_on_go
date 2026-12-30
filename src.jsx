import React, { lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Layers,
  LogIn,
  Flame,
  BookOpen,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import "./phase-one.css";
import { CONTACT_EMAIL, LOCATION } from "./src/data/seedData";
import { dbService } from "./src/services/firebase";
import VibeCodingSpotlight from "./src/components/VibeCodingSpotlight";
import SkillsShowcase from "./src/components/SkillsShowcase";
import AchieveShowcase from "./src/components/AchieveShowcase";
import TrainerSection from "./src/components/TrainerSection";
import UpdatesSection from "./src/components/UpdatesSection";
import AboutSection from "./src/components/AboutSection";
import ContactSection from "./src/components/ContactSection";
import RegistrationModal from "./src/components/RegistrationModal";
import LoginPortalModal from "./src/components/LoginPortalModal";
import CoursePlanModal from "./src/components/CoursePlanModal";
import FloatingNav from "./src/components/FloatingNav";
import LandingStory from "./src/components/LandingStory";
import ProjectFan from "./src/components/ProjectFan";
import "./campus.css";
import "./editorial.css";
import "./glass-nav.css";
import { useEditorialMotion } from "./src/components/editorial";

const FAQS = [
  [
    "Do I need prior coding experience for Vibe Coding?",
    "Not at all! This cohort is designed from zero coding knowledge—all you need is basic computer usage and a free Gmail account. We build everything live together.",
  ],
  [
    "What is the course fee and is GST included?",
    "The Limited Time Offer fee is ₹4,199 (slashed from ₹7,999), excluding GST. At the Razorpay payment portal, 18% GST (₹755.82) is added transparently for a total of ₹4,954.82.",
  ],
  [
    "What are the live class dates and timings?",
    "7 live 90-minute sessions (10.5 hours total) on 17 Jan (Sun), 23 Jan (Sat), 24 Jan (Sun), 30 Jan (Sat), 31 Jan (Sun), 6 Feb (Sat), and 7 Feb (Sun). Saturdays 6:00–7:30 PM & Sundays 2:00–3:30 PM IST.",
  ],
  [
    "Do I have to pay extra for AI or hosting tools?",
    "No! We target ₹0 extra software cost using free tiers of Google Antigravity, GitHub, Supabase, Vercel, and Flutter.",
  ],
  [
    "Can our college department invite Sathish Kumar P A for a workshop?",
    "Yes! Use the Contact Us form below with your department name, student count, and preferred dates to plan a campus Vibe Coding bootcamp.",
  ],
];

function Brand() {
  return (
    <a className="brand" href="#home">
      <Layers size={33} color="#5b3df5" strokeWidth={2.7} />
      SkillOn<span>Go</span>
    </a>
  );
}

function App() {
  const [courses, setCourses] = useState([]);
  const [updates, setUpdates] = useState([]);

  const [regModal, setRegModal] = useState({ open: false, course: null });
  const [planOpen, setPlanOpen] = useState(false);
  const [planDay, setPlanDay] = useState(null);
  const [projectPreview, setProjectPreview] = useState(null);
  const [loginPortal, setLoginPortal] = useState({ open: false, email: "" });

  async function loadAll() {
    const [c, u] = await Promise.all([
      dbService.getCourses(),
      dbService.getUpdates(),
    ]);
    setCourses(c);
    setUpdates(u);
  }

  useEffect(() => {
    loadAll();
  }, []);

  const vibeCodingCourse =
    courses.find((c) => c.id === "vibe-coding") || courses[0] || null;
  useEditorialMotion(Boolean(vibeCodingCourse));

  useEffect(() => {
    const isLogin = loginPortal.open;
    const isRegistration = regModal.open;
    if (!isLogin && !isRegistration && !planOpen) return;
    const panel = Array.from(document.querySelectorAll(".modal-backdrop .modal-box[aria-modal=true]")).at(-1);
    const opener = document.activeElement;
    if (!panel) return;
    const getControls = () => [...panel.querySelectorAll(
      "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary",
    )].filter((control) => control.tabIndex >= 0 && control.getClientRects().length);
    const frame = requestAnimationFrame(() => getControls()[0]?.focus({ preventScroll: true }));
    const onKey = (event) => {
      if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (isLogin) setLoginPortal({ open: false, email: "" });
        else if (isRegistration) setRegModal({ open: false, course: null });
        else setPlanOpen(false);
      } else if (event.key === "Tab") {
        const controls = getControls();
        const first = controls[0], last = controls.at(-1);
        if (!panel.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [planOpen, regModal.open, loginPortal.open]);

  function openRegistration(course) {
    setRegModal({ open: true, course: course || vibeCodingCourse });
  }

  function openPlan(day) {
    setPlanDay(typeof day === "number" ? day : null);
    setPlanOpen(true);
  }

  return (
    <div id="home">
      <div className="offer-ribbon">
        <div className="wrap ribbon-inner">
          <span>
            <Flame size={15} /> <strong>Limited Time Offer:</strong> Vibe Coding Live Cohort
            (Starts 17 Jan) — <strong>₹4,199</strong>{" "}
            <s>₹7,999</s> <small className="ribbon-gst">(excl. GST)</small>
          </span>
          <div className="ribbon-actions">
            <button onClick={openPlan}>View 7-Day Plan</button>
            <button
              className="ribbon-cta"
              onClick={() => openRegistration(vibeCodingCourse)}
            >
              Grab Seat →
            </button>
          </div>
        </div>
      </div>

      <main>
        <LandingStory onOpenPlan={openPlan} onEnroll={() => openRegistration(vibeCodingCourse)} />

        <FloatingNav brand={<Brand />}
          onLogin={() => setLoginPortal({ open: true, email: "" })}
          onEnroll={() => openRegistration(vibeCodingCourse)} />

        <section className="hero phase-section">
          <div className="wrap split">
            <div className="intro"><small className="hero-kicker"><i /> Live Online Cohort • Zero Coding Needed</small></div>
            <ProjectFan onOpenPlan={openPlan} />
            <div className="intro hero-summary">
              <p>
                Join <strong>Prof. Sathish Kumar P A</strong> (Ex-TCS, Founder of SkillOnGo) for 7
                high-energy live sessions. Go from zero coding knowledge to deploying your own
                full-stack web app &amp; Flutter mobile prototype.
              </p>
              <div className="hero-price-strip">
                <span className="hero-offer-tag">Limited Time Offer</span>
                <strong>₹4,199</strong>
                <s>₹7,999</s>
                <span className="muted-sm">+ 18% GST • Starts 17 Jan</span>
              </div>
              <div className="actions">
                <button
                  className="primary btn-glow"
                  onClick={() => openRegistration(vibeCodingCourse)}
                >
                  Enroll in Vibe Coding <ArrowRight />
                </button>
                <button
                  className="secondary"
                  onClick={openPlan}
                >
                  <BookOpen size={18} /> View Full Course Plan
                </button>
              </div>
            </div>
          </div>
        </section>

        <VibeCodingSpotlight
          course={vibeCodingCourse}
          onRegister={openRegistration}
          onOpenPlan={openPlan}
        />

        <SkillsShowcase
          onOpenPlan={openPlan}
          onRegister={() => openRegistration(vibeCodingCourse)}
        />

        <AchieveShowcase
          onRegister={() => openRegistration(vibeCodingCourse)}
          preview={projectPreview}
          onPreview={setProjectPreview}
          onClosePreview={() => setProjectPreview(null)}
        />

        <TrainerSection onRegister={() => openRegistration(vibeCodingCourse)} />

        <UpdatesSection updates={updates} />

        <section id="colleges" className="wrap panel">
          <img className="workshop-photo" src="./images/workshop/computer-lab.webp"
            srcSet="./images/workshop/computer-lab-small.webp 720w, ./images/workshop/computer-lab.webp 1500w"
            sizes="(max-width: 700px) 85vw, (max-width: 1280px) 90vw, 1100px"
            width="1500" height="600" loading="lazy"
            alt="Illustrative engineering college computer lab with code editors and project dashboards open on the screens" />
          <div>
            <small>For Colleges &amp; Campuses</small>
            <h2>Bring a live Vibe Coding bootcamp to your campus</h2>
            <p>
              Give your students hands-on experience building real AI-powered web apps in a single
              weekend or 3-day department workshop led directly by Prof. Sathish Kumar P A.
            </p>
            <a className="primary" href="#contact">
              Book a College Workshop <ArrowUpRight />
            </a>
          </div>
          <div className="workshop-topics">
            {[
              ["Hands-on AI app building with Google Antigravity", "Turn a symposium brief into a working event website."],
              ["Real React + Supabase projects ready for placements", "Connect a responsive expense dashboard to persistent storage."],
              ["Custom curriculum for 1st-year to final-year batches", "Start with a personal profile or plan a full-stack project for your department."],
            ].map(([title, description], index) => (
              <details key={title} name="workshop" open={index === 0}>
                <summary>{title}</summary>
                <div className="workshop-topic-copy"><p>{description}</p></div>
              </details>
            ))}
          </div>
        </section>

        <AboutSection />

        <section id="faq" className="wrap section faq-section">
          <div className="faq-head">
            <small className="pill-label">Got Questions?</small>
            <h2 style={{ marginTop: 10 }}>Frequently Asked Questions</h2>
          </div>
          <div className="faq-list">
            {FAQS.map(([q, a]) => (
              <details key={q} name="questions">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        {vibeCodingCourse && <aside className="wrap enrollment-band">
          <div><h2>Build with us live</h2>
            <p>₹{(vibeCodingCourse.price || 4199).toLocaleString("en-IN")} + 18% GST · 7 sessions starting {vibeCodingCourse.startDate}</p>
          </div>
          <button className="primary" onClick={() => openRegistration(vibeCodingCourse)}>Reserve Seat <ArrowUpRight /></button>
        </aside>}
        <ContactSection onEnquirySaved={loadAll} />
      </main>

      <footer>
        <div className="wrap bar">
          <Brand />
          <span>{LOCATION}</span>
          <div className="footer-links">
            <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
            <button
              className="link-btn"
              onClick={() => setLoginPortal({ open: true, email: "" })}
            >
              <LogIn size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Login Portal
            </button>
          </div>
        </div>
      </footer>

      <CoursePlanModal
        key={planDay ?? "overview"}
        initialDay={planDay}
        open={planOpen}
        course={vibeCodingCourse}
        onClose={() => setPlanOpen(false)}
        onRegister={openRegistration}
      />

      <RegistrationModal
        open={regModal.open}
        course={regModal.course}
        courses={courses}
        onClose={() => setRegModal({ open: false, course: null })}
        onSuccess={loadAll}
        onOpenStudentPortal={(email) =>
          setLoginPortal({ open: true, email })
        }
      />

      <LoginPortalModal
        open={loginPortal.open}
        initialEmail={loginPortal.email}
        courses={courses}
        onClose={() => setLoginPortal({ open: false, email: "" })}
        onDataChanged={loadAll}
        onRegisterCourse={openRegistration}
      />
    </div>
  );
}

const AdminPage = lazy(() => import("./src/components/AdminPage"));
const adminRoute = window.location.pathname.replace(/\/$/, "") === "/admin";
if (adminRoute && window.location.pathname.endsWith("/")) {
  window.history.replaceState(null, "", "/admin" + window.location.search);
}
createRoot(document.getElementById("root")).render(adminRoute
  ? <Suspense fallback={<p role="status">Loading admin dashboard…</p>}><AdminPage /></Suspense>
  : <App />);
