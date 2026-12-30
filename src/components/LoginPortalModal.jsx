import React, { useState, useEffect } from "react";
import {
  X,
  LogIn,
  LogOut,
  KeyRound,
  Users,
  FolderUp,
  BookOpen,
  Bell,
  MessageSquare,
  Mail,
  Download,
  Trash2,
  Plus,
  Video,
  Calendar,
  FileText,
  ExternalLink,
  Receipt,
  CheckCircle2,
  Tag,
  FileDown,
} from "lucide-react";
import { authService, authFetch } from "../services/auth";
import { downloadRegistrationBillPdf } from "../services/invoicePdf";
import { AdminWorkspace, AdminAnalytics, AdminRecords, AdminFilters, AdminSettings, studentColumns, enquiryColumns, mailColumns, inPeriod } from "./admin/AdminWorkspace";

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function LoginPortalModal({
  open,
  initialEmail = "",
  courses,
  onClose,
  onDataChanged,
  onRegisterCourse,
  adminPage = false,
}) {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // login | signup
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(adminPage);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [profileCount, setProfileCount] = useState(null);
  const [period, setPeriod] = useState({ preset: "all", from: "", to: "" });
  const [search, setSearch] = useState("");
  const [batch, setBatch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [materialView, setMaterialView] = useState("grid");

  // Change password state
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");

  // Portal data
  const [adminTab, setAdminTab] = useState("overview");
  const [registrations, setRegistrations] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [mailLogs, setMailLogs] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [localCourses, setLocalCourses] = useState(courses || []);
  const [editingCoupon, setEditingCoupon] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    courseId: "vibe-coding",
    discountAmount: 500,
    validUntil: "2026-12-31",
  });

  // Admin forms
  const [matForm, setMatForm] = useState({
    title: "",
    moduleTag: "Day 1",
    description: "",
    externalUrl: "",
    file: null,
  });
  const [uploading, setUploading] = useState(false);
  const [newUpdate, setNewUpdate] = useState({
    badge: "Batch Update",
    date: "",
    title: "",
    body: "",
  });

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    authService.me({ serverOnly: false }).then((u) => {
      if (!mounted) return;
      if (u && (!adminPage || u.role === "admin")) {
        if (!adminPage && u.role === "admin") {
          window.location.assign("/admin");
          return;
        }
        setUser(u);
        if (!u.mustChangePassword) loadDashboard(u);
      }
      setChecking(false);
    });
    return () => { mounted = false; };
  }, [open, adminPage]);

  async function loadDashboard(activeUser) {
    if (activeUser.role === "admin" && !adminPage) return;
    setRefreshing(true);
    try {
      const [regs, mats, courseList] = await Promise.all([
        authFetch("./api/registrations"),
        authService.getMaterials(),
        authFetch("./api/courses"),
      ]);
      setRegistrations(regs);
      setMaterials(mats);
      setLocalCourses(courseList);

      if (activeUser.role === "admin") {
        const [upds, enqs, logs, cpns] = await Promise.all([
          authFetch("./api/updates"),
          authFetch("./api/enquiries"),
          authFetch("./api/mail-logs"),
          authFetch("./api/coupons"),
        ]);
        setUpdates(upds);
        setEnquiries(enqs);
        setMailLogs(logs);
        setCoupons(cpns);
      }
    } catch (error) {
      if (adminPage) setAuthError(error.message || "Could not load dashboard records.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!adminPage || user?.role !== "admin" || user.mustChangePassword) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ from: period.from, to: period.to });
    setProfileCount(null);
    authFetch(`/api/admin/student-count?${params}`, { serverOnly: false, signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setProfileCount(result.count); })
      .catch(() => {});
    return () => controller.abort();
  }, [adminPage, user, period, refreshVersion]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      const loggedUser =
        authMode === "login"
          ? await authService.login(email, password, { serverOnly: false })
          : await authService.register(fullName, email, password);
      if (!adminPage && loggedUser.role === "admin") {
        window.location.assign("/admin");
        return;
      }
      if (adminPage && loggedUser.role !== "admin") {
        setPassword("");
        throw new Error("Administrator access is required.");
      }
      setUser(loggedUser);
      setPassword("");
      if (!loggedUser.mustChangePassword) {
        await loadDashboard(loggedUser);
      }
    } catch (err) {
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setAuthError("");
    setPwdMsg("");
    if (newPwd.length < 6) {
      setAuthError("New password must be at least 6 characters.");
      return;
    }
    if (newPwd !== confirmPwd) {
      setAuthError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const updated = await authService.changePassword(newPwd);
      setUser(updated);
      setNewPwd("");
      setConfirmPwd("");
      setShowChangePwd(false);
      setPwdMsg("Password updated & securely hashed!");
      await loadDashboard(updated);
    } catch (err) {
      setAuthError(err.message || "Could not update password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUploadMaterial(e) {
    e.preventDefault();
    setAuthError("");
    if (!matForm.title.trim()) return;
    if (!matForm.file && !matForm.externalUrl.trim()) {
      setAuthError("Attach a file (PDF/PPT/ZIP/DOCX) or paste a link.");
      return;
    }
    setUploading(true);
    try {
      await authService.uploadMaterial(matForm);
      setMatForm({ title: "", moduleTag: "Day 1", description: "", externalUrl: "", file: null });
      const fileInput = document.getElementById("mat-file-input");
      if (fileInput) fileInput.value = "";
      setMaterials(await authService.getMaterials());
    } catch (err) {
      setAuthError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteMaterial(id) {
    await authService.deleteMaterial(id);
    setMaterials((records) => records.filter((material) => material.id !== id));
  }

  async function handleAddUpdate(e) {
    e.preventDefault();
    if (!newUpdate.title.trim()) return;
    await authFetch("./api/updates", { method: "POST", body: JSON.stringify(newUpdate) });
    setNewUpdate({ badge: "Batch Update", date: "", title: "", body: "" });
    setUpdates(await authFetch("./api/updates"));
    if (onDataChanged) onDataChanged();
  }

  async function handleDeleteUpdate(id) {
    await authFetch(`./api/updates/${encodeURIComponent(id)}`, { method: "DELETE" });
    setUpdates((records) => records.filter((update) => update.id !== id));
    if (onDataChanged) onDataChanged();
  }

  async function handleAddCoupon(e) {
    e.preventDefault();
    if (!couponForm.code.trim() || !couponForm.validUntil) return;
    await authFetch("./api/coupons", {
      method: "POST",
      body: JSON.stringify({
        ...couponForm,
        code: couponForm.code.trim().toUpperCase(),
        discountAmount: Number(couponForm.discountAmount) || 0,
      }),
    });
    setCouponForm({ code: "", courseId: "vibe-coding", discountAmount: 500, validUntil: "" });
    setEditingCoupon(false);
    setCoupons(await authFetch("./api/coupons"));
  }

  async function handleDeleteCoupon(id) {
    await authFetch(`./api/coupons/${encodeURIComponent(id)}`, { method: "DELETE" });
    setCoupons((records) => records.filter((coupon) => coupon.id !== id));
  }

  async function handleUpdateCourse(courseObj) {
    await authFetch("./api/courses", { method: "POST", body: JSON.stringify(courseObj) });
    setLocalCourses((records) => records.map((course) => course.id === courseObj.id ? courseObj : course));
    if (onDataChanged) onDataChanged();
  }

  async function exportCSV(rows) {
    try {
      const { exportAdminReport } = await import("./admin/adminExports");
      await exportAdminReport({ format: "csv", title: "Student enrollments", columns: studentColumns, period, rows });
    } catch (error) {
      setAuthError(error.message || "Could not export records.");
    }
  }

  async function runAdmin(action) {
    setAuthError("");
    try {
      await action();
    } catch (error) {
      setAuthError(error.message || "The action could not be completed.");
    }
  }

  function handleLogout() {
    authService.logout();
    setUser(null);
    setRegistrations([]);
    setMaterials([]);
    setCoupons([]);
    setUpdates([]);
    setEnquiries([]);
    setMailLogs([]);
    setLocalCourses([]);
    setProfileCount(null);
    setSelectedStudent(null);
    setAdminTab("overview");
    setSearch("");
    setBatch("");
    setPaymentStatus("");
    setShowChangePwd(false);
    setPwdMsg("");
    setAuthError("");
  }

  if (!open) return null;

  const needsPasswordChange = user && (user.mustChangePassword || showChangePwd);
  const Frame = adminPage ? AdminWorkspace : "div";
  const visibleRegistrations = registrations.filter((row) => inPeriod(row.createdAt, period)
    && (!batch || row.courseTitle === batch) && (!paymentStatus || row.paymentStatus === paymentStatus));
  const matches = (...values) => values.some((value) => String(value ?? "").toLowerCase().includes(search.trim().toLowerCase()));
  const adminData = { registrations, materials, coupons, courses: localCourses, updates, enquiries, mail: mailLogs };

  return (
    <Frame {...(adminPage ? {
      user: user && !needsPasswordChange ? user : null,
      tab: adminTab,
      onTab: (tab) => { setAdminTab(tab); setSearch(""); },
      data: adminData,
      onRefresh: () => { setAuthError(""); setRefreshVersion((version) => version + 1); loadDashboard(user); },
      refreshing,
      onLogout: handleLogout,
      onPassword: () => setShowChangePwd(true),
    } : { className: "modal-backdrop", onClick: (e) => e.target === e.currentTarget && onClose() })}>
      <div
        {...(adminPage ? { className: user && !needsPasswordChange ? "admin-content" : "admin-auth" } : {
          className: `modal-box ${user && !needsPasswordChange ? "modal-xl" : ""}`,
          role: "dialog", "aria-modal": "true", "aria-labelledby": "portal-title",
        })}
      >
        {!adminPage && <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>}

        {/* ---------- 1. NOT LOGGED IN ---------- */}
        {checking && <p role="status">Checking your session…</p>}
        {!user && !checking ? (
          <div>
            <small>SkillOnGo Portal</small>
            <h2 id="portal-title" style={{ marginTop: 6 }}>
              {adminPage ? "Sign in to SkillOnGo Admin" : authMode === "login" ? "Sign In to SkillOnGo" : "Create Student Account"}
            </h2>
            <p className="muted-sm">
              {authMode === "login"
                ? "Sign in with your email and password to access your course materials or admin dashboard."
                : "Registered for Vibe Coding? Create your password using the same email to unlock materials."}
            </p>

            {!adminPage && <div className="auth-switch">
              <button
                type="button"
                className={authMode === "login" ? "active" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={authMode === "signup" ? "active" : ""}
                onClick={() => {
                  setAuthMode("signup");
                  setAuthError("");
                }}
              >
                Student Sign Up
              </button>
            </div>}

            <form className="auth-form" onSubmit={handleAuthSubmit}>
              {authMode === "signup" ? (
                <label>
                  Full Name
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </label>
              ) : null}
              <label>
                Email Address
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  required
                  placeholder={authMode === "signup" ? "Min 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {authError ? <p className="err-text">{authError}</p> : null}
              <button type="submit" className="primary" disabled={loading}>
                <LogIn size={16} />
                {loading
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Sign In"
                    : "Create Account"}
              </button>
              {adminPage && authMode === "login" && (
                <button
                  type="button"
                  className="ghost"
                  disabled={loading}
                  onClick={async () => {
                    setAuthError("");
                    setLoading(true);
                    try {
                      const demoPwd = localStorage.getItem("skillongo_demo_admin_pwd") || "Sathish";
                      const loggedUser = await authService.login("sathishpask@gmail.com", demoPwd, { serverOnly: false });
                      setUser(loggedUser);
                      setPassword("");
                      if (!loggedUser.mustChangePassword) await loadDashboard(loggedUser);
                    } catch (err) {
                      setAuthError(err.message || "Demo sign in failed.");
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  Open Demo Admin Panel
                </button>
              )}
            </form>
          </div>
        ) : null}

        {/* ---------- 2. FORCED OR OPTIONAL PASSWORD CHANGE ---------- */}
        {needsPasswordChange ? (
          <div>
            <small>Security Required</small>
            <h2 id="portal-title" style={{ marginTop: 6 }}>
              {user.mustChangePassword ? "Change Your Initial Password" : "Update Password"}
            </h2>
            <p className="muted-sm">
              {user.mustChangePassword
                ? `Welcome ${user.name}! For security, please set a new password before entering the Admin Dashboard. Your new password will be securely hashed in PostgreSQL.`
                : "Enter a new password (minimum 6 characters)."}
            </p>
            <form className="auth-form" onSubmit={handleChangePassword}>
              <label>
                New Password
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                />
              </label>
              <label>
                Confirm New Password
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Re-enter new password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                />
              </label>
              {authError ? <p className="err-text">{authError}</p> : null}
              <div className="actions">
                <button type="submit" className="primary" disabled={loading}>
                  <KeyRound size={16} />
                  {loading ? "Saving..." : "Save Hashed Password"}
                </button>
                {!user.mustChangePassword ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setShowChangePwd(false)}
                  >
                    Cancel
                  </button>
                ) : (
                  <button type="button" className="secondary" onClick={handleLogout}>
                    Sign Out
                  </button>
                )}
              </div>
            </form>
          </div>
        ) : null}

        {/* ---------- 3. ADMIN DASHBOARD ---------- */}
        {adminPage && user?.role === "admin" && !needsPasswordChange ? (
          <>
            {authError && <p className="err-text" role="alert">{authError}</p>}
            {pwdMsg && <p role="status">{pwdMsg}</p>}
            {adminTab !== "settings" && <AdminFilters period={period} onPeriod={setPeriod}>
              {!["overview", "reports", "courses"].includes(adminTab) &&
                <label>Search <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>}
              {adminTab === "registrations" && <>
                <label>Batch <select value={batch} onChange={(event) => setBatch(event.target.value)}>
                  <option value="">All batches</option>
                  {[...new Set(registrations.map((row) => row.courseTitle).filter(Boolean))].map((name) => <option key={name}>{name}</option>)}
                </select></label>
                <label>Payment status <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
                  <option value="">All statuses</option>
                  {[...new Set(registrations.map((row) => row.paymentStatus).filter(Boolean))].map((status) => <option key={status}>{status}</option>)}
                </select></label>
                <button type="button" className="secondary" onClick={() => exportCSV(visibleRegistrations.filter((row) =>
                  studentColumns.some(([, key]) => String(row[key] ?? "").toLowerCase().includes(search.trim().toLowerCase()))
                ))}><Download size={16} /> Export filtered CSV</button>
              </>}
            </AdminFilters>}
            {["overview", "reports"].includes(adminTab) &&
              <AdminAnalytics data={adminData} period={period} profileCount={profileCount} reports={adminTab === "reports"} />}
            {adminTab === "settings" && <AdminSettings user={user} onPassword={() => setShowChangePwd(true)} />}
            {adminTab === "registrations" && <>
              <AdminRecords rows={visibleRegistrations} columns={studentColumns} search={search}
                onSelect={setSelectedStudent}
                actions={(row) => <button type="button" onClick={() => runAdmin(() => downloadRegistrationBillPdf(row))}><FileDown size={15} /> Bill</button>} />
              {selectedStudent && <dialog className="admin-student-drawer"
                ref={(element) => { if (element && !element.open) element.showModal(); }}
                onCancel={() => setSelectedStudent(null)} aria-label="Student enrollment details">
                <button type="button" aria-label="Close student details" onClick={() => setSelectedStudent(null)}><X /></button>
                <h2>{selectedStudent.studentName}</h2>
                <dl>{[...studentColumns.slice(1), ["Phone", "phone"], ["Invoice", "invoiceNumber"]].map(([label, key, format]) =>
                  <div key={key}><dt>{label}</dt><dd>{format ? format(selectedStudent[key]) : selectedStudent[key] || "—"}</dd></div>)}</dl>
              </dialog>}
            </>}
            {adminTab === "materials" ? (
              <div>
                <form className="admin-form" onSubmit={handleUploadMaterial}>
                  <h5>Upload Material for Enrolled Students</h5>
                  <div className="form-row">
                    <input
                      required
                      placeholder="Material title (e.g. Day 1 Slides & Prompts PDF) *"
                      value={matForm.title}
                      onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                    />
                    <select
                      value={matForm.moduleTag}
                      onChange={(e) => setMatForm({ ...matForm, moduleTag: e.target.value })}
                    >
                      <option>Pre-Course Setup</option>
                      <option>Day 1</option>
                      <option>Day 2</option>
                      <option>Day 3</option>
                      <option>Day 4</option>
                      <option>Day 5</option>
                      <option>Day 6</option>
                      <option>Day 7</option>
                      <option>Bonus Video / Prompt Pack</option>
                    </select>
                  </div>
                  <input
                    placeholder="Short description / instructions (optional)"
                    value={matForm.description}
                    onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
                  />
                  <div className="form-row">
                    <label>
                      Upload File (PDF, PPT, ZIP, DOCX — max 25 MB)
                      <input
                        id="mat-file-input"
                        type="file"
                        onChange={(e) =>
                          setMatForm({ ...matForm, file: e.target.files?.[0] || null })
                        }
                      />
                    </label>
                    <label>
                      Or External Link (YouTube / Google Drive / GitHub)
                      <input
                        type="url"
                        placeholder="https://..."
                        value={matForm.externalUrl}
                        onChange={(e) => setMatForm({ ...matForm, externalUrl: e.target.value })}
                      />
                    </label>
                  </div>
                  {authError ? <p className="err-text">{authError}</p> : null}
                  <button type="submit" className="primary" disabled={uploading}>
                    <FolderUp size={15} /> {uploading ? "Uploading..." : "Publish Material"}
                  </button>
                </form>

                <div className="admin-filters"><label>Material view
                  <select value={materialView} onChange={(event) => setMaterialView(event.target.value)}>
                    <option value="grid">Grid</option><option value="list">List</option>
                  </select>
                </label></div>
                <div className={`admin-list admin-material-${materialView}`}>
                  {materials.length === 0 ? (
                    <p className="muted-sm">No materials uploaded yet.</p>
                  ) : (
                    materials.filter((m) => inPeriod(m.createdAt, period) && matches(m.title, m.fileName, m.moduleTag)).map((m) => (
                      <div className="admin-item" key={m.id}>
                        <div>
                          <em className="badge-accent">{m.moduleTag}</em>{" "}
                          <strong>{m.title}</strong>
                          {m.description ? <p className="muted-sm">{m.description}</p> : null}
                          <div className="mat-links">
                            {m.fileUrl ? (
                              <a href={m.fileUrl} target="_blank" rel="noreferrer" className="link-btn">
                                <FileText size={14} /> {m.fileName} ({formatBytes(m.fileSize)})
                              </a>
                            ) : null}
                            {m.externalUrl ? (
                              <a href={m.externalUrl} target="_blank" rel="noreferrer" className="link-btn">
                                <ExternalLink size={14} /> Open Link
                              </a>
                            ) : null}
                          </div>
                        </div>
                        <button
                          className="secondary btn-sm"
                          aria-label="Delete material"
                          onClick={() => runAdmin(() => handleDeleteMaterial(m.id))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {adminTab === "coupons" ? (
              <div>
                <form className="admin-form" onSubmit={(event) => runAdmin(() => handleAddCoupon(event))}>
                  <h5>{editingCoupon ? "Edit coupon" : "Create course coupon"}</h5>
                  <div className="form-row">
                    <input
                      required
                      readOnly={editingCoupon}
                      placeholder="Coupon code (e.g. EARLYBIRD500) *"
                      value={couponForm.code}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                      }
                    />
                    <select
                      value={couponForm.courseId}
                      onChange={(e) => setCouponForm({ ...couponForm, courseId: e.target.value })}
                    >
                      {localCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                      <option value="all">All Courses</option>
                    </select>
                  </div>
                  <div className="form-row">
                    <label>
                      Discount Amount (₹)
                      <input
                        type="number"
                        min="1"
                        required
                        value={couponForm.discountAmount}
                        onChange={(e) =>
                          setCouponForm({ ...couponForm, discountAmount: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Valid Till Date
                      <input
                        type="date"
                        required
                        value={couponForm.validUntil}
                        onChange={(e) =>
                          setCouponForm({ ...couponForm, validUntil: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <button type="submit" className="primary">
                    <Plus size={15} /> Save Coupon
                  </button>
                  {editingCoupon && <button type="button" onClick={() => {
                    setEditingCoupon(false);
                    setCouponForm({ code: "", courseId: "vibe-coding", discountAmount: 500, validUntil: "" });
                  }}>Cancel edit</button>}
                </form>

                <div className="admin-list" style={{ marginTop: 16 }}>
                  {coupons.filter((c) => inPeriod(c.createdAt, period) && matches(c.code, c.courseId)).map((c) => (
                    <div className="admin-item" key={c.id}>
                      <div>
                        <em className="badge-accent">{c.code}</em>{" "}
                        <strong>₹{c.discountAmount} OFF</strong>
                        <p className="muted-sm">
                          {localCourses.find((course) => course.id === c.courseId)?.title || c.courseId} · Valid through {c.validUntil}
                          {" · "}{!c.active ? "Inactive" : c.validUntil < new Date().toISOString().slice(0, 10) ? "Expired" : "Active"}
                        </p>
                      </div>
                      <button type="button" onClick={() => { setCouponForm(c); setEditingCoupon(true); }}>Edit coupon</button>
                      <button
                        className="secondary btn-sm"
                        aria-label="Delete coupon"
                        onClick={() => runAdmin(() => handleDeleteCoupon(c.id))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {adminTab === "courses" ? (
              <div className="admin-list">
                {localCourses.map((c) => (
                  <div className="admin-item" key={c.id}>
                    <div>
                      <strong>{c.title}</strong> (₹{c.price} + GST • {c.startDate})
                      <p className="muted-sm">{c.schedule}</p>
                    </div>
                    <input
                      type="url"
                      placeholder="Paste Live Google Meet / Zoom link"
                      defaultValue={c.meetLink || ""}
                      aria-label={`Meeting link for ${c.title}`}
                      onBlur={(event) => {
                        const meetLink = event.target.value.trim();
                        if (meetLink !== (c.meetLink || "") && event.target.validity.valid) {
                          runAdmin(() => handleUpdateCourse({ ...c, meetLink }));
                        }
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : null}

            {adminTab === "updates" ? (
              <div>
                <form className="admin-form" onSubmit={(event) => runAdmin(() => handleAddUpdate(event))}>
                  <h5>Publish Announcement</h5>
                  <div className="form-row">
                    <input
                      placeholder="Badge (e.g. Limited Offer)"
                      aria-label="Announcement category"
                      list="announcement-categories"
                      value={newUpdate.badge}
                      onChange={(e) => setNewUpdate({ ...newUpdate, badge: e.target.value })}
                    />
                    <datalist id="announcement-categories">
                      {[...new Set(["Batch Update", "Limited Offer", "Course Materials", ...updates.map((update) => update.badge)])]
                        .filter(Boolean).map((label) => <option key={label} value={label} />)}
                    </datalist>
                    <input
                      placeholder="Date label"
                      value={newUpdate.date}
                      onChange={(e) => setNewUpdate({ ...newUpdate, date: e.target.value })}
                    />
                  </div>
                  <input
                    required
                    placeholder="Title *"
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
                    <Plus size={15} /> Publish
                  </button>
                </form>
                <div className="admin-list" style={{ marginTop: 14 }}>
                  {updates.filter((u) => inPeriod(u.createdAt, period) && matches(u.title, u.badge, u.body)).map((u) => (
                    <div className="admin-item" key={u.id}>
                      <div>
                        <strong>{u.title}</strong> ({u.date})
                        <p className="muted-sm">{u.body}</p>
                      </div>
                      <button className="secondary btn-sm" onClick={() => runAdmin(() => handleDeleteUpdate(u.id))}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {adminTab === "enquiries" && <AdminRecords rows={enquiries.filter((row) => inPeriod(row.createdAt, period))}
              columns={enquiryColumns} search={search} actions={(enquiry) =>
                <select aria-label={`Status for ${enquiry.name}`} value={enquiry.status} onChange={(event) => {
                  const status = event.target.value;
                  runAdmin(async () => {
                    await authFetch(`./api/enquiries/${encodeURIComponent(enquiry.id)}`, {
                      method: "PATCH", body: JSON.stringify({ status }),
                    });
                    setEnquiries((rows) => rows.map((row) => row.id === enquiry.id ? { ...row, status } : row));
                  });
                }}>
                  <option>New</option><option>Replied</option><option>Resolved</option>
                </select>} />}
            {adminTab === "mail" && <>
              <p className="admin-note">Showing the latest 200 log entries. Delivery confirmation is unavailable.</p>
              <AdminRecords rows={mailLogs.filter((row) => inPeriod(row.createdAt, period))} columns={mailColumns} search={search} />
            </>}
          </>
        ) : null}

        {/* ---------- 4. STUDENT DASHBOARD ---------- */}
        {user && !needsPasswordChange && user.role !== "admin" ? (
          <div>
            <div className="portal-head">
              <div>
                <small>Student Dashboard • {user.email}</small>
                <h2 id="portal-title">Welcome, {user.name}</h2>
              </div>
              <div className="actions">
                <button className="secondary btn-sm" onClick={() => setShowChangePwd(true)}>
                  <KeyRound size={14} /> Password
                </button>
                <button className="secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={14} /> Logout
                </button>
              </div>
            </div>

            {registrations.length === 0 ? (
              <div className="empty-box">
                <p>You haven&apos;t enrolled in Vibe Coding with {user.email} yet.</p>
                <button
                  className="primary"
                  onClick={() => {
                    onClose();
                    onRegisterCourse(localCourses[0]);
                  }}
                >
                  Enroll in Vibe Coding (Starts 17 Jan)
                </button>
              </div>
            ) : (
              <>
                <div className="portal-cards">
                  {registrations.map((reg) => {
                    const c = localCourses.find((x) => x.id === reg.courseId) || localCourses[0];
                    return (
                      <div className="portal-card" key={reg.id}>
                        <div className="row">
                          <em className="badge-accent">{reg.paymentStatus || "Paid"}</em>
                          <span className="muted-sm">
                            <Receipt size={13} style={{ verticalAlign: "middle" }} /> {reg.paymentId}
                          </span>
                        </div>
                        <h3>{reg.courseTitle}</h3>
                        {c ? (
                          <>
                            <p className="muted-sm">
                              <Calendar size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                              {c.schedule}
                            </p>
                            {c.sessionDates?.length ? (
                              <div className="mini-dates">
                                {c.sessionDates.map((d) => (
                                  <span key={d}>{d}</span>
                                ))}
                              </div>
                            ) : null}
                            <div className="actions" style={{ marginTop: 12, flexWrap: "wrap" }}>
                              {c.meetLink ? (
                                <a
                                  href={c.meetLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="primary btn-sm"
                                >
                                  <Video size={15} /> Join Live Class
                                </a>
                              ) : null}
                              <button
                                className="secondary btn-sm"
                                onClick={() => downloadRegistrationBillPdf(reg)}
                              >
                                <FileDown size={14} /> Download PDF Bill
                              </button>
                            </div>
                          </>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 24 }}>
                  <h4>Course Materials &amp; Recordings</h4>
                  {materials.length === 0 ? (
                    <p className="muted-sm">
                      No materials uploaded yet. Prof. Sathish Kumar P A will upload slides, prompts,
                      and setup guides here!
                    </p>
                  ) : (
                    <div className="admin-list" style={{ marginTop: 10 }}>
                      {materials.map((m) => (
                        <div className="admin-item" key={m.id}>
                          <div>
                            <em className="badge-accent">{m.moduleTag}</em>{" "}
                            <strong>{m.title}</strong>
                            {m.description ? <p className="muted-sm">{m.description}</p> : null}
                          </div>
                          <div className="actions">
                            {m.fileUrl ? (
                              <a
                                href={m.fileUrl}
                                download={m.fileName}
                                className="primary btn-sm"
                              >
                                <Download size={14} /> Download
                              </a>
                            ) : null}
                            {m.externalUrl ? (
                              <a
                                href={m.externalUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="secondary btn-sm"
                              >
                                <ExternalLink size={14} /> Open Resource
                              </a>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}
