import React from "react";
import { Target, Code2, Users, Award } from "lucide-react";

export default function AboutSection() {
  const pillars = [
    {
      Icon: Code2,
      title: "Project-First Learning",
      desc: "Every course ends with a real, working project you built yourself—not just slides or theory.",
    },
    {
      Icon: Users,
      title: "Live Mentor Guidance",
      desc: "Interactive weekend online sessions and college workshops where you debug and ship alongside mentors.",
    },
    {
      Icon: Target,
      title: "Built for Beginners & Builders",
      desc: "From Vibe Coding with AI to Python, React, and ML, we meet students at their current level.",
    },
    {
      Icon: Award,
      title: "Rooted in Thoothukudi",
      desc: "Helping students and colleges across Tamil Nadu and beyond gain practical, industry-ready tech skills.",
    },
  ];

  return (
    <section className="wrap section" id="about">
      <div className="about-grid">
        <div>
          <small>About SkillOnGo</small>
          <img className="campus-photo" src="./lab.webp" width="1440" height="810" loading="lazy"
            srcSet="./lab-small.webp 720w, ./lab.webp 1440w" sizes="(max-width: 900px) 90vw, 46vw"
            alt="AI-generated illustration of a hands-on programming workshop in a college computer lab" />
          <h2 style={{ marginTop: 10 }}>Practical tech training built around shipping real projects</h2>
          <p>
            SkillOnGo started in Thoothukudi with a simple goal: bridge the gap between classroom theory
            and real-world software building. Whether you are writing your first line of Python, launching
            your first AI-powered app in Vibe Coding, or preparing a college batch for placements, every
            session focuses on hands-on execution.
          </p>
          <div className="stats-row">
            <div>
              <strong>7+</strong>
              <span>Guided Tracks</span>
            </div>
            <div>
              <strong>100%</strong>
              <span>Hands-On Projects</span>
            </div>
            <div>
              <strong>Live</strong>
              <span>Online &amp; Campus</span>
            </div>
          </div>
        </div>
        <div className="pillars-grid">
          {pillars.map(({ Icon, title, desc }) => (
            <div className="pillar-card" key={title}>
              <b>
                <Icon size={22} aria-hidden="true" />
              </b>
              <h4>{title}</h4>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
