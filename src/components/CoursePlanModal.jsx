import React, { useEffect, useState } from "react";
import {
  X,
  BookOpen,
  Calendar,
  Layers,
  Gift,
  Check,
  ArrowUpRight,
  Sparkles,
  Code2,
} from "lucide-react";
import {
  COURSE_OVERVIEW,
  COURSE_SCHEDULE,
  PROJECTS_LIST,
  BONUS_CLASSES,
  DELIVERABLES,
  LIFECYCLE_STEPS,
} from "../data/vibeCodingPlan";

export default function CoursePlanModal({ open, course, onClose, onRegister, initialDay }) {
  const [tab, setTab] = useState(initialDay ? "days" : "overview");
  const [activeDay, setActiveDay] = useState(initialDay || 1);

  useEffect(() => {
    if (open && initialDay) {
      setTab("days");
      setActiveDay(initialDay);
    }
  }, [open, initialDay]);

  if (!open) return null;

  const dayObj = COURSE_SCHEDULE.find((d) => d.day === activeDay) || COURSE_SCHEDULE[0];

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-box modal-xl plan-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-title"
      >
        <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        <div className="plan-head">
          <small>
            <Sparkles size={14} /> SkillOnGo Detailed Curriculum
          </small>
          <h2 id="plan-title">Vibe Coding: Build &amp; Ship with AI</h2>
          <p className="muted-sm">
            From Zero Coding Knowledge to a Live Full-Stack Web App + Flutter Mobile Prototype
          </p>
        </div>

        <div className="admin-tabs">
          <button
            className={tab === "overview" ? "active" : ""}
            onClick={() => setTab("overview")}
          >
            <BookOpen size={15} /> Overview &amp; Schedule
          </button>
          <button
            className={tab === "days" ? "active" : ""}
            onClick={() => setTab("days")}
          >
            <Calendar size={15} /> Day-by-Day Plan <span>7 Days</span>
          </button>
          <button
            className={tab === "projects" ? "active" : ""}
            onClick={() => setTab("projects")}
          >
            <Layers size={15} /> Projects &amp; Deliverables
          </button>
          <button
            className={tab === "bonuses" ? "active" : ""}
            onClick={() => setTab("bonuses")}
          >
            <Gift size={15} /> 10 Bonus Videos
          </button>
        </div>

        <div className="plan-body">
          {tab === "overview" ? (
            <>
              <div className="plan-grid-2">
                <div>
                  <h4>1. Course Overview</h4>
                  <div className="table-wrap">
                    <table className="compact-table">
                      <tbody>
                        {COURSE_OVERVIEW.map(([k, v]) => (
                          <tr key={k}>
                            <td className="muted-sm"><strong>{k}</strong></td>
                            <td>{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4>2. Complete 7-Day Schedule</h4>
                  <p className="muted-sm">Click any day to inspect its full module breakdown.</p>
                  <div className="schedule-list">
                    {COURSE_SCHEDULE.map((s) => (
                      <button
                        key={s.day}
                        type="button"
                        className="schedule-row-btn"
                        onClick={() => {
                          setActiveDay(s.day);
                          setTab("days");
                        }}
                      >
                        <span className="day-chip">Day {s.day}</span>
                        <div className="sched-info">
                          <strong>{s.date} — {s.title}</strong>
                          <span className="muted-sm">Outcome: {s.outcome}</span>
                        </div>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lifecycle-box">
                <h4>Teaching Strategy: AI Development Lifecycle</h4>
                <div className="lifecycle-steps">
                  {LIFECYCLE_STEPS.map((step, i) => (
                    <span className="life-pill" key={step}>
                      <b>{i + 1}</b> {step}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {tab === "days" ? (
            <div>
              <div className="day-selector">
                {COURSE_SCHEDULE.map((s) => (
                  <button
                    key={s.day}
                    type="button"
                    className={activeDay === s.day ? "active" : ""}
                    onClick={() => setActiveDay(s.day)}
                  >
                    Day {s.day} • {s.date.split(" ")[0]} {s.date.split(" ")[1]}
                  </button>
                ))}
              </div>

              <div className="day-detail-card">
                <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
                  <em className="badge-accent">Day {dayObj.day} • {dayObj.date}</em>
                  <span className="muted-sm">
                    <strong>Practical Outcome:</strong> {dayObj.outcome}
                  </span>
                </div>
                <h3 style={{ marginTop: 12 }}>{dayObj.title}</h3>
                <p>{dayObj.objective}</p>

                {dayObj.breakdown ? (
                  <div style={{ marginTop: 16 }}>
                    <h5>90-Minute Session Breakdown</h5>
                    <div className="table-wrap">
                      <table className="compact-table">
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Topic</th>
                            <th>Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dayObj.breakdown.map(([time, topic, dur]) => (
                            <tr key={time}>
                              <td><code>{time}</code></td>
                              <td>{topic}</td>
                              <td>{dur}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                <div className="plan-grid-2" style={{ marginTop: 18 }}>
                  <div>
                    <h5>Key Topics Covered</h5>
                    {dayObj.topics.map((t) => (
                      <div className="item" key={t}>
                        <Check size={16} /> <span>{t}</span>
                      </div>
                    ))}
                  </div>
                  <div className="day-box-side">
                    <div className="info-tile">
                      <small><Code2 size={13} /> Hands-On Project</small>
                      <p>{dayObj.project}</p>
                    </div>
                    <div className="info-tile">
                      <small>Assignment</small>
                      <p>{dayObj.assignment}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "projects" ? (
            <div className="plan-grid-2">
              <div>
                <h4>4 Projects Students Complete</h4>
                <div className="admin-list" style={{ marginTop: 12 }}>
                  {PROJECTS_LIST.map((p, idx) => (
                    <div className="admin-item" key={p.name}>
                      <div>
                        <strong>0{idx + 1}. {p.name}</strong>
                        <p className="muted-sm">{p.tech}</p>
                      </div>
                      <em className="badge-accent">{p.level}</em>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4>Course Deliverables</h4>
                <div style={{ marginTop: 12 }}>
                  {DELIVERABLES.map((d) => (
                    <div className="item" key={d}>
                      <Check size={16} /> <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {tab === "bonuses" ? (
            <div>
              <h4>10 Additional Bonus Recorded Classes (Included Free)</h4>
              <p className="muted-sm">
                Prerecorded walkthroughs provided alongside the 7 live sessions so you can set up smoothly and go further.
              </p>
              <div className="table-wrap" style={{ marginTop: 12 }}>
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Bonus Video Topic</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BONUS_CLASSES.map(([num, topic, dur]) => (
                      <tr key={num}>
                        <td><strong>{num}</strong></td>
                        <td>{topic}</td>
                        <td><em className="badge-accent">{dur}</em></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <div className="plan-footer">
          <div>
            <strong style={{ fontSize: 19 }}>₹{(course?.price || 4199).toLocaleString("en-IN")}</strong>{" "}
            <span className="price-slash-dark">₹{(course?.originalPrice || 7999).toLocaleString("en-IN")}</span>
            <span className="muted-sm"> • Limited Time Offer (excl. 18% GST) • Starts 17 Jan</span>
          </div>
          <button
            className="primary"
            onClick={() => {
              onClose();
              onRegister(course);
            }}
          >
            Register &amp; Pay <ArrowUpRight />
          </button>
        </div>
      </div>
    </div>
  );
}
