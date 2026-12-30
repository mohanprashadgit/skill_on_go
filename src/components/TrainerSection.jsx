import React, { useEffect, useRef } from "react";
import { reducedMotion } from "./phaseMotion";
import { GraduationCap, Sparkles, CheckCircle2, ArrowUpRight, Linkedin } from "lucide-react";

export default function TrainerSection({ onRegister }) {
  const credentials = useRef(null);

  useEffect(() => {
    const list = credentials.current;
    if (!list || reducedMotion() || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      list.dataset.revealed = "true";
      observer.disconnect();
    }, { threshold: 0.25 });

    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="trainer-band" id="trainer">
      <div className="wrap section">
        <div className="trainer-card">
          <div className="trainer-visual" onPointerMove={({ pointerType, currentTarget, clientX, clientY }) => {
            if (pointerType !== "mouse" || reducedMotion()) return;
            const box = currentTarget.getBoundingClientRect();
            const tilt = (clientX - box.left) / box.width - .5;
            const lift = (clientY - box.top) / box.height - .5;
            currentTarget.style.transform = `perspective(900px) rotateY(${tilt * 9}deg) rotateX(${-lift * 9}deg)`;
          }} onPointerLeave={({ currentTarget }) => currentTarget.style.removeProperty("transform")}>
            <div className="trainer-portrait-stage">
              <div className="trainer-portrait-title" aria-hidden="true">
                <span>Welcome to</span>
                <strong>SkillOnGo</strong>
              </div>
              <img className="trainer-workshop-photo" src="./images/trainer/sathish-kumar-cutout.png" width="1448" height="1086"
                loading="lazy" alt="Sathish Kumar P A — Professor, Ex-TCS, and Founder of SkillOnGo" />
            </div>
            <ul className="trainer-badges" ref={credentials} aria-label="Professional credentials">
              <li>
                <div className="credential-logo"><GraduationCap aria-hidden="true" /></div>
                <strong>Professor</strong>
                <small>Academic Experience</small>
              </li>
              <li>
                <div className="credential-logo">
                  <img className="tcs-badge-logo" src="./images/trainer/tcs-logo.png" alt="" />
                </div>
                <strong>Ex. TCS Employee</strong>
                <small>Industry Experience</small>
              </li>
              <li>
                <div className="credential-logo credential-brand" aria-hidden="true">
                  <img src="./skillongo.svg" alt="" />
                  <span className="credential-wordmark">SkillOn<span>Go</span></span>
                </div>
                <strong>Founder, SkillOnGo</strong>
              </li>
            </ul>
            <div className="trainer-quote">
              &ldquo;My rule is simple: 20% concepts, 80% live building. You don&apos;t just watch
              slides—you ship real apps with me in class.&rdquo;
            </div>
          </div>

          <div className="trainer-content">
            <small className="pill-label">
              <Sparkles size={14} /> Meet Your Trainer
            </small>
            <h2>Sathish Kumar P A</h2>
            <p className="trainer-sub">
              Professor • Ex. TCS Employee • Founder, SkillOnGo
            </p>
            <p>
              Combining enterprise software engineering experience from{" "}
              <strong>Tata Consultancy Services (TCS)</strong>{" "}
              <img className="tcs-inline-logo" src="./images/trainer/tcs-logo.png" alt="TCS" /> with years of academic mentorship as a{" "}
              <strong>Professor</strong>, Sathish Kumar P A founded <strong>SkillOnGo</strong> to help
              students and beginners cross the gap from theory to shipping real, live software.
            </p>

            <div className="trainer-points">
              <div className="item">
                <CheckCircle2 size={18} />
                <span>8+ years bridging corporate IT engineering &amp; university teaching</span>
              </div>
              <div className="item">
                <CheckCircle2 size={18} />
                <span>Hands-on builder shipping production web &amp; AI apps with Google Antigravity</span>
              </div>
              <div className="item">
                <CheckCircle2 size={18} />
                <span>Beginner-first teaching style—zero prior programming experience required</span>
              </div>
            </div>

            <div className="actions" style={{ marginTop: 22 }}>
              <button className="primary" onClick={onRegister}>
                Learn Live with Sathish <ArrowUpRight />
              </button>
              <a className="secondary" href="#contact">
                Ask a Question
              </a>
              <a className="secondary" href="https://www.linkedin.com/in/sathishpask/" target="_blank" rel="noopener noreferrer" aria-label="Sathish Kumar P A on LinkedIn">
                <Linkedin size={16} /> LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
