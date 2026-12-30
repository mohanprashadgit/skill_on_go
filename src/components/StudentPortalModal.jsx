import React, { useState, useEffect } from "react";
import { X, GraduationCap, Video, Calendar, Award, Receipt, LogOut } from "lucide-react";
import { dbService } from "../services/firebase";

export default function StudentPortalModal({
  open,
  initialEmail = "",
  courses,
  onClose,
  onRegisterClick,
}) {
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [loggedEmail, setLoggedEmail] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && initialEmail) {
      setEmailInput(initialEmail);
      loadStudentData(initialEmail);
    }
  }, [open, initialEmail]);

  async function loadStudentData(email) {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    setLoading(true);
    try {
      const regs = await dbService.getRegistrationsByEmail(clean);
      setRegistrations(regs);
      setLoggedEmail(clean);
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="modal-box modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-title"
      >
        <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        <div className="portal-head">
          <div>
            <small>Student Module</small>
            <h2 id="student-title">SkillOnGo Student Portal</h2>
          </div>
          {loggedEmail ? (
            <button
              className="secondary"
              onClick={() => {
                setLoggedEmail("");
                setRegistrations([]);
              }}
            >
              <LogOut size={15} /> Switch Account
            </button>
          ) : null}
        </div>

        {!loggedEmail ? (
          <form
            className="portal-login"
            onSubmit={(e) => {
              e.preventDefault();
              loadStudentData(emailInput);
            }}
          >
            <p>
              Enter the email address you used during course registration to view your enrolled
              batch, live class links, session calendar, and payment receipts.
            </p>
            <div className="verify-box">
              <input
                type="email"
                required
                placeholder="Enter your registered email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <button type="submit" className="primary" disabled={loading}>
                <GraduationCap size={16} />
                {loading ? "Loading..." : "Access Portal"}
              </button>
            </div>
          </form>
        ) : (
          <div className="portal-body">
            <p className="muted-sm">
              Signed in as <strong>{loggedEmail}</strong>
            </p>

            {registrations.length === 0 ? (
              <div className="empty-box">
                <p>No course registrations found for {loggedEmail} yet.</p>
                <button
                  className="primary"
                  onClick={() => {
                    onClose();
                    onRegisterClick(courses[0]);
                  }}
                >
                  Register for Vibe Coding (Starts 17 Jan)
                </button>
              </div>
            ) : (
              <div className="portal-cards">
                {registrations.map((reg) => {
                  const courseObj = courses.find((c) => c.id === reg.courseId);
                  return (
                    <div className="portal-card" key={reg.id}>
                      <div className="row">
                        <em className="badge-accent">{reg.paymentStatus || "Paid"}</em>
                        <span className="muted-sm">
                          <Receipt size={14} style={{ verticalAlign: "middle" }} />{" "}
                          {reg.paymentId}
                        </span>
                      </div>
                      <h3>{reg.courseTitle}</h3>
                      {courseObj ? (
                        <>
                          <p className="muted-sm">
                            <Calendar size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                            {courseObj.schedule}
                          </p>
                          {courseObj.sessionDates?.length ? (
                            <div className="mini-dates">
                              {courseObj.sessionDates.map((d) => (
                                <span key={d}>{d}</span>
                              ))}
                            </div>
                          ) : null}
                          {courseObj.meetLink ? (
                            <a
                              href={courseObj.meetLink}
                              target="_blank"
                              rel="noreferrer"
                              className="primary"
                              style={{ marginTop: 12 }}
                            >
                              <Video size={16} /> Join Live Class
                            </a>
                          ) : (
                            <p className="muted-sm" style={{ marginTop: 10 }}>
                              Live class link will be shared before batch start.
                            </p>
                          )}
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
