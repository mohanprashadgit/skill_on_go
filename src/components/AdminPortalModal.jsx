import React, { useState, useEffect } from "react";
import {
  X,
  Lock,
  Users,
  BookOpen,
  Bell,
  MessageSquare,
  Award,
  Mail,
  Trash2,
  Plus,
  Download,
  LogOut,
} from "lucide-react";
import { dbService, isFirebaseConfigured } from "../services/firebase";
import { sendMail } from "../services/mail";

const ADMIN_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || "skillongo-admin";

export default function AdminPortalModal({ open, onClose, onDataChanged }) {
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [tab, setTab] = useState("registrations");

  const [registrations, setRegistrations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [mailLogs, setMailLogs] = useState([]);

  // Forms
  const [newUpdate, setNewUpdate] = useState({ badge: "Batch Update", date: "", title: "", body: "" });
  const [newCert, setNewCert] = useState({ id: "", studentName: "", email: "", courseTitle: "Vibe Coding — Build & Ship with AI" });
  const [newCourse, setNewCourse] = useState({
    title: "",
    category: "AI",
    level: "Beginner",
    price: 1499,
    startDate: "",
    schedule: "",
    summary: "",
    meetLink: "",
  });

  async function refreshAll() {
    const [r, c, u, e, certs, m] = await Promise.all([
      dbService.getRegistrations(),
      dbService.getCourses(),
      dbService.getUpdates(),
      dbService.getEnquiries(),
      dbService.getCertificates(),
      dbService.getMailLogs(),
    ]);
    setRegistrations(r);
    setCourses(c);
    setUpdates(u);
    setEnquiries(e);
    setCertificates(certs);
    setMailLogs(m);
  }

  useEffect(() => {
    if (open && unlocked) {
      refreshAll();
    }
  }, [open, unlocked]);

  if (!open) return null;

  function handleLogin(e) {
    e.preventDefault();
    if (passInput === ADMIN_PASSCODE) {
      setUnlocked(true);
      setAuthErr("");
    } else {
      setAuthErr("Incorrect admin passcode.");
    }
  }

  function exportRegistrationsCSV() {
    const headers = ["ID", "Name", "Email", "Phone", "College", "Course", "Amount", "PaymentID", "Date"];
    const rows = registrations.map((r) => [
      r.id,
      r.studentName,
      r.email,
      r.phone,
      r.college || "",
      r.courseTitle,
      r.amount,
      r.paymentId,
      r.createdAt,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skillongo-registrations.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddUpdate(e) {
    e.preventDefault();
    if (!newUpdate.title.trim()) return;
    await dbService.addUpdate(newUpdate);
    setNewUpdate({ badge: "Batch Update", date: "", title: "", body: "" });
    await refreshAll();
    if (onDataChanged) onDataChanged();
  }

  async function handleDeleteUpdate(id) {
    await dbService.deleteUpdate(id);
    await refreshAll();
    if (onDataChanged) onDataChanged();
  }

  async function handleIssueCert(e) {
    e.preventDefault();
    if (!newCert.id.trim() || !newCert.studentName.trim()) return;
    await dbService.issueCertificate(newCert);
    if (newCert.email) {
      await sendMail({
        to: newCert.email,
        toName: newCert.studentName,
        subject: `SkillOnGo | Your Certificate (${newCert.id.toUpperCase()})`,
        message: `Congratulations ${newCert.studentName}!\n\nYour completion certificate for "${newCert.courseTitle}" has been issued.\nCertificate ID: ${newCert.id.toUpperCase()}\n\nAnyone can verify it anytime on the SkillOnGo website.`,
        type: "certificate-issued",
      });
    }
    setNewCert({ id: "", studentName: "", email: "", courseTitle: "Vibe Coding — Build & Ship with AI" });
    await refreshAll();
  }

  async function handleSaveCourse(e) {
    e.preventDefault();
    if (!newCourse.title.trim()) return;
    await dbService.saveCourse({
      ...newCourse,
      price: Number(newCourse.price) || 0,
      iconKey: "Sparkles",
      mode: "Live Online",
      outcomes: ["Hands-on live project", "Guided mentor sessions", "Completion certificate"],
      seatsTotal: 30,
      seatsFilled: 0,
    });
    setNewCourse({
      title: "",
      category: "AI",
      level: "Beginner",
      price: 1499,
      startDate: "",
      schedule: "",
      summary: "",
      meetLink: "",
    });
    await refreshAll();
    if (onDataChanged) onDataChanged();
  }

  async function handleUpdateMeetLink(course, meetLink) {
    await dbService.saveCourse({ ...course, meetLink });
    await refreshAll();
    if (onDataChanged) onDataChanged();
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box modal-xl" role="dialog" aria-modal="true" aria-labelledby="admin-title">
        <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        <div className="portal-head">
          <div>
            <small>
              Admin Module •{" "}
              {isFirebaseConfigured ? "Connected to VPS PostgreSQL" : "Local Demo DB Mode"}
            </small>
            <h2 id="admin-title">SkillOnGo Admin Console</h2>
          </div>
          {unlocked ? (
            <button className="secondary" onClick={() => setUnlocked(false)}>
              <LogOut size={15} /> Lock
            </button>
          ) : null}
        </div>

        {!unlocked ? (
          <form className="portal-login" onSubmit={handleLogin}>
            <p>
              Enter your Admin Passcode to manage courses, Razorpay registrations, updates,
              enquiries, certificates, and mail logs.
            </p>
            <div className="verify-box">
              <input
                type="password"
                placeholder="Admin passcode (default: skillongo-admin)"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
              />
              <button type="submit" className="primary">
                <Lock size={16} /> Unlock Admin
              </button>
            </div>
            {authErr ? <p className="err-text">{authErr}</p> : null}
          </form>
        ) : (
          <div>
            <div className="admin-tabs">
              {[
                ["registrations", "Registrations", Users, registrations.length],
                ["courses", "Courses", BookOpen, courses.length],
                ["updates", "Updates", Bell, updates.length],
                ["enquiries", "Enquiries", MessageSquare, enquiries.length],
                ["mail", "Mail Logs", Mail, mailLogs.length],
              ].map(([key, label, Icon, count]) => (
                <button
                  key={key}
                  className={tab === key ? "active" : ""}
                  onClick={() => setTab(key)}
                >
                  <Icon size={15} /> {label} <span>{count}</span>
                </button>
              ))}
            </div>

            {tab === "registrations" ? (
              <div className="admin-panel">
                <div className="row" style={{ marginBottom: 14 }}>
                  <h4>Student Registrations &amp; Payments</h4>
                  <button className="secondary" onClick={exportRegistrationsCSV}>
                    <Download size={15} /> Export CSV
                  </button>
                </div>
                {registrations.length === 0 ? (
                  <p className="muted-sm">No registrations recorded yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Course</th>
                          <th>Amount</th>
                          <th>Payment ID</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {registrations.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <strong>{r.studentName}</strong>
                              <br />
                              <span className="muted-sm">{r.email} • {r.phone}</span>
                            </td>
                            <td>{r.courseTitle}</td>
                            <td>₹{r.amount}</td>
                            <td><code>{r.paymentId}</code></td>
                            <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}

            {tab === "courses" ? (
              <div className="admin-panel">
                <h4>Manage Courses &amp; Live Class Links</h4>
                <div className="admin-list">
                  {courses.map((c) => (
                    <div className="admin-item" key={c.id}>
                      <div>
                        <strong>{c.title}</strong> (₹{c.price} • {c.startDate})
                        <p className="muted-sm">{c.schedule}</p>
                      </div>
                      <input
                        type="url"
                        placeholder="Paste Google Meet / Zoom link"
                        defaultValue={c.meetLink || ""}
                        onBlur={(e) => handleUpdateMeetLink(c, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <form className="admin-form" onSubmit={handleSaveCourse}>
                  <h5>Add New Course</h5>
                  <div className="form-row">
                    <input
                      placeholder="Course title *"
                      required
                      value={newCourse.title}
                      onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                    />
                    <input
                      type="number"
                      placeholder="Fee (INR)"
                      value={newCourse.price}
                      onChange={(e) => setNewCourse({ ...newCourse, price: e.target.value })}
                    />
                  </div>
                  <div className="form-row">
                    <input
                      placeholder="Start date (e.g. 17 Jan)"
                      value={newCourse.startDate}
                      onChange={(e) => setNewCourse({ ...newCourse, startDate: e.target.value })}
                    />
                    <input
                      placeholder="Schedule (e.g. Sat 6-7:30 PM)"
                      value={newCourse.schedule}
                      onChange={(e) => setNewCourse({ ...newCourse, schedule: e.target.value })}
                    />
                  </div>
                  <input
                    placeholder="Short summary"
                    value={newCourse.summary}
                    onChange={(e) => setNewCourse({ ...newCourse, summary: e.target.value })}
                  />
                  <button type="submit" className="primary">
                    <Plus size={15} /> Save Course
                  </button>
                </form>
              </div>
            ) : null}

            {tab === "updates" ? (
              <div className="admin-panel">
                <form className="admin-form" onSubmit={handleAddUpdate}>
                  <h5>Publish Announcement</h5>
                  <div className="form-row">
                    <input
                      placeholder="Badge (e.g. Live Cohort)"
                      value={newUpdate.badge}
                      onChange={(e) => setNewUpdate({ ...newUpdate, badge: e.target.value })}
                    />
                    <input
                      placeholder="Date label (e.g. Starts 17 Jan)"
                      value={newUpdate.date}
                      onChange={(e) => setNewUpdate({ ...newUpdate, date: e.target.value })}
                    />
                  </div>
                  <input
                    placeholder="Update title *"
                    required
                    value={newUpdate.title}
                    onChange={(e) => setNewUpdate({ ...newUpdate, title: e.target.value })}
                  />
                  <textarea
                    rows={2}
                    placeholder="Details..."
                    value={newUpdate.body}
                    onChange={(e) => setNewUpdate({ ...newUpdate, body: e.target.value })}
                  />
                  <button type="submit" className="primary">
                    <Plus size={15} /> Publish Update
                  </button>
                </form>
                <div className="admin-list" style={{ marginTop: 16 }}>
                  {updates.map((u) => (
                    <div className="admin-item" key={u.id}>
                      <div>
                        <strong>{u.title}</strong> ({u.date})
                        <p className="muted-sm">{u.body}</p>
                      </div>
                      <button
                        className="secondary"
                        aria-label="Delete update"
                        onClick={() => handleDeleteUpdate(u.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "enquiries" ? (
              <div className="admin-panel">
                <h4>Contact Us Enquiries</h4>
                {enquiries.length === 0 ? (
                  <p className="muted-sm">No enquiries yet.</p>
                ) : (
                  <div className="admin-list">
                    {enquiries.map((enq) => (
                      <div className="admin-item" key={enq.id}>
                        <div>
                          <strong>{enq.name}</strong> ({enq.email} • {enq.phone || "No phone"})
                          <p className="muted-sm">
                            <b>{enq.topic}:</b> {enq.message}
                          </p>
                        </div>
                        <select
                          value={enq.status}
                          onChange={async (e) => {
                            await dbService.updateEnquiryStatus(enq.id, e.target.value);
                            refreshAll();
                          }}
                        >
                          <option>New</option>
                          <option>Replied</option>
                          <option>Resolved</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {tab === "certificates" ? (
              <div className="admin-panel">
                <form className="admin-form" onSubmit={handleIssueCert}>
                  <h5>Issue New Certificate</h5>
                  <div className="form-row">
                    <input
                      placeholder="Certificate ID (e.g. SOG-2026-VC02) *"
                      required
                      value={newCert.id}
                      onChange={(e) => setNewCert({ ...newCert, id: e.target.value })}
                    />
                    <input
                      placeholder="Student Name *"
                      required
                      value={newCert.studentName}
                      onChange={(e) => setNewCert({ ...newCert, studentName: e.target.value })}
                    />
                  </div>
                  <div className="form-row">
                    <input
                      type="email"
                      placeholder="Student Email (optional, sends mail)"
                      value={newCert.email}
                      onChange={(e) => setNewCert({ ...newCert, email: e.target.value })}
                    />
                    <input
                      placeholder="Course Title *"
                      required
                      value={newCert.courseTitle}
                      onChange={(e) => setNewCert({ ...newCert, courseTitle: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="primary">
                    <Award size={15} /> Issue Certificate
                  </button>
                </form>
                <div className="admin-list" style={{ marginTop: 16 }}>
                  {certificates.map((c) => (
                    <div className="admin-item" key={c.id}>
                      <div>
                        <strong>{c.id}</strong> — {c.studentName}
                        <p className="muted-sm">{c.courseTitle} • Issued {c.issuedDate}</p>
                      </div>
                      <em className="badge-accent">{c.status}</em>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "mail" ? (
              <div className="admin-panel">
                <h4>Mail Module Activity Logs</h4>
                {mailLogs.length === 0 ? (
                  <p className="muted-sm">No emails sent or queued yet.</p>
                ) : (
                  <div className="admin-list">
                    {mailLogs.map((m) => (
                      <div className="admin-item" key={m.id}>
                        <div>
                          <strong>To: {m.to}</strong> — {m.subject}
                          <p className="muted-sm">
                            Provider: {m.provider} • Status: {m.status} •{" "}
                            {new Date(m.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
