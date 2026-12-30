import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Bell, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronRight, FileBarChart,
  FolderUp, KeyRound, LayoutDashboard, LogOut, Mail, Menu, MessageSquare,
  Moon, RefreshCw, Settings, Sun, Tag, Users, X,
} from "lucide-react";

const AdminCharts = lazy(() => import("./AdminCharts"));
const modules = [
  ["overview", "Overview", LayoutDashboard],
  ["registrations", "Registered Students", Users],
  ["materials", "Course Materials", FolderUp],
  ["coupons", "Coupons", Tag],
  ["courses", "Batch & Meet Link", BookOpen],
  ["updates", "Updates & Announcements", Bell],
  ["enquiries", "Enquiries", MessageSquare],
  ["mail", "Mail Logs", Mail],
  ["reports", "Reports & Analytics", ChartNoAxesCombined],
  ["settings", "Settings", Settings],
];

const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-IN", {
  dateStyle: "medium", timeZone: "UTC",
}) : "—";
export const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR",
}).format(Number(value) || 0);
const isoDay = (date) => date.toISOString().slice(0, 10);
const statusKey = (value) => String(value || "").toLowerCase();
const pendingEnquiry = (item) => statusKey(item.status) === "new";

export function inPeriod(value, { from, to }) {
  if (!from && !to) return true;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  const day = isoDay(new Date(timestamp));
  return (!from || day >= from) && (!to || day <= to);
}

export function AdminFilters({ period, onPeriod, children }) {
  const change = (preset) => {
    const now = new Date();
    const days = { today: 1, week: 7, month: 30, quarter: 90 }[preset];
    const start = new Date(now);
    if (days) start.setUTCDate(now.getUTCDate() - days + 1);
    onPeriod({ preset, from: days ? isoDay(start) : "", to: days ? isoDay(now) : "" });
  };
  return <div className="admin-filters">
    <label>Reporting period
      <select value={period.preset} onChange={(event) => change(event.target.value)}>
        <option value="all">All time</option>
        <option value="today">Today</option>
        <option value="week">Last 7 days</option>
        <option value="month">Last 30 days</option>
        <option value="quarter">Last 90 days</option>
        <option value="custom">Custom dates</option>
      </select>
    </label>
    {period.preset === "custom" && <>
      <label>From (UTC)<input type="date" value={period.from} max={period.to || undefined}
        onChange={(event) => onPeriod({ ...period, from: event.target.value })} /></label>
      <label>To (UTC)<input type="date" value={period.to} min={period.from || undefined}
        onChange={(event) => onPeriod({ ...period, to: event.target.value })} /></label>
    </>}
    {children}
  </div>;
}

export function AdminWorkspace({ user, tab, onTab, data, onRefresh, refreshing, onLogout, onPassword, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("skillongo-theme") === "dark" ? "dark" : "light");
  const changeTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("skillongo-theme", next);
    setTheme(next);
  };
  const title = modules.find(([id]) => id === tab)?.[1] || "Overview";
  const newEnquiries = data.enquiries.filter(pendingEnquiry).length;
  const brand = <a className="admin-brand" href="/" aria-label="SkillOnGo public site">
    <img src="/skillongo.svg" width="28" height="28" alt="" /> <span>SkillOnGo</span>
  </a>;
  if (!user) return <main className="admin-site admin-signin" data-admin-theme={theme}>
    {brand}{children}
  </main>;

  return <div className="admin-site admin-layout" data-admin-theme={theme} data-collapsed={collapsed}
    data-drawer={drawer} onKeyDown={(event) => { if (event.key === "Escape") setDrawer(false); }}>
    {drawer && <button className="admin-scrim" aria-label="Close navigation" onClick={() => setDrawer(false)} />}
    <aside id="admin-navigation" className="admin-sidebar">
      <div className="admin-sidebar-brand">{brand}<button type="button" className="admin-drawer-close admin-icon"
        onClick={() => setDrawer(false)} aria-label="Close navigation"><X /></button></div>
      <nav aria-label="Admin modules">
        {modules.map(([key, label, Icon]) => <button key={key} type="button" aria-label={label}
          aria-current={tab === key ? "page" : undefined} title={label} onClick={() => { onTab(key); setDrawer(false); }}>
          <Icon aria-hidden="true" /><span>{label}</span>
          {Array.isArray(data[key]) && <em>{data[key].length}</em>}
        </button>)}
      </nav>
      <button className="admin-sidebar-logout" type="button" onClick={onLogout} aria-label="Log out"><LogOut /><span>Log out</span></button>
    </aside>
    <main className="admin-main">
      <header className="admin-topbar">
        <button type="button" className="admin-icon admin-collapse" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed} aria-controls="admin-navigation" onClick={() => setCollapsed(!collapsed)}><Menu /></button>
        <button type="button" className="admin-icon admin-drawer-toggle" aria-label="Open navigation"
          aria-expanded={drawer} aria-controls="admin-navigation" onClick={() => setDrawer(!drawer)}><Menu /></button>
        <div className="admin-breadcrumb">Admin <ChevronRight size={14} /> <span>{title}</span></div>
        <div className="admin-top-actions">
          <button type="button" className="admin-icon" aria-label="Refresh records" onClick={onRefresh} disabled={refreshing}><RefreshCw /></button>
          <button type="button" className="admin-icon" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={changeTheme}>{theme === "dark" ? <Sun /> : <Moon />}</button>
          <details className="admin-popover">
            <summary className="admin-icon" aria-label={`Notifications, ${newEnquiries} new enquiries`}><Bell />{newEnquiries > 0 && <i />}</summary>
            <div><strong>Notifications</strong><p>{newEnquiries ? `${newEnquiries} new enquiries` : "No new enquiries."}</p>
              {newEnquiries > 0 && <button type="button" onClick={(event) => { onTab("enquiries"); event.currentTarget.closest("details").open = false; }}>View enquiries</button>}
            </div>
          </details>
          <details className="admin-popover">
            <summary className="admin-avatar" aria-label="Admin profile">{(user.name || user.email || "A").charAt(0).toUpperCase()}</summary>
            <div><strong>{user.name}</strong><p>{user.email}</p>
              <button type="button" onClick={onPassword}><KeyRound size={15} /> Change password</button>
              <button type="button" onClick={onLogout}><LogOut size={15} /> Log out</button>
            </div>
          </details>
        </div>
      </header>
      {refreshing && <div className="admin-loading" role="status">Refreshing dashboard records…</div>}
      <div className="admin-main-body">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  </div>;
}

export function AdminRecords({ rows, columns, search = "", actions, onSelect }) {
  const [sort, setSort] = useState({ key: "", asc: true });
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = rows.filter((row) => !term || columns.some(([, key]) => String(row[key] ?? "").toLowerCase().includes(term)));
    if (sort.key) result.sort((a, b) => String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? ""), undefined, { numeric: true }) * (sort.asc ? 1 : -1));
    return result;
  }, [rows, columns, search, sort]);
  useEffect(() => setPage(0), [search, sort]);
  const last = Math.max(0, Math.ceil(filtered.length / 12) - 1);
  const shownPage = Math.min(page, last);
  if (!filtered.length) return <p className="admin-empty">No records match the current filters.</p>;
  return <section className="admin-card admin-records">
    <div className="table-wrap"><table>
      <thead><tr>{columns.map(([label, key]) => <th key={key} aria-sort={sort.key === key ? (sort.asc ? "ascending" : "descending") : "none"}>
        <button type="button" onClick={() => setSort({ key, asc: sort.key !== key || !sort.asc })}>{label}{sort.key === key && (sort.asc ? " ↑" : " ↓")}</button>
      </th>)}{(actions || onSelect) && <th>Actions</th>}</tr></thead>
      <tbody>{filtered.slice(shownPage * 12, shownPage * 12 + 12).map((row) => <tr key={row.id}>
        {columns.map(([label, key, format]) => <td key={key} data-label={label}>{format ? format(row[key], row) : row[key] || "—"}</td>)}
        {(actions || onSelect) && <td>{onSelect && <button type="button" onClick={() => onSelect(row)}>Details</button>}{actions?.(row)}</td>}
      </tr>)}</tbody>
    </table></div>
    <div className="admin-pagination"><span>{filtered.length} records</span>
      <button type="button" disabled={!shownPage} onClick={() => setPage(shownPage - 1)}>Previous</button>
      <span>{shownPage + 1} / {last + 1}</span>
      <button type="button" disabled={shownPage >= last} onClick={() => setPage(shownPage + 1)}>Next</button>
    </div>
  </section>;
}

export const studentColumns = [
  ["Student", "studentName"], ["Email", "email"], ["College", "college"], ["Batch", "courseTitle"],
  ["Payment status", "paymentStatus"], ["Recorded amount", "amount", money], ["Enrolled", "createdAt", dateLabel],
];
export const enquiryColumns = [
  ["Name", "name"], ["Email", "email"], ["Topic", "topic"], ["Message", "message"], ["Status", "status"], ["Received", "createdAt", dateLabel],
];
export const mailColumns = [
  ["Recipient", "to"], ["Subject", "subject"], ["Provider", "provider"], ["Status", "status"], ["Logged", "createdAt", dateLabel],
];

export function AdminAnalytics({ data, period, profileCount, reports }) {
  const [grouping, setGrouping] = useState("week");
  const [report, setReport] = useState("registrations");
  const [reportSearch, setReportSearch] = useState("");
  const [exportError, setExportError] = useState("");
  const filtered = Object.fromEntries(Object.entries(data).map(([key, rows]) => [key,
    key === "courses" ? rows : rows.filter((row) => inPeriod(row.createdAt, period))]));
  const { registrations, enquiries, mail, materials, coupons, courses } = filtered;
  const distinctStudents = new Set(registrations.map((record) => record.email?.trim().toLowerCase()).filter(Boolean)).size;
  const paid = registrations.filter((row) => /^paid\b/i.test(row.paymentStatus || "")).length;
  const pending = registrations.filter((row) => /^pending\b/i.test(row.paymentStatus || "")).length;
  const today = isoDay(new Date());
  const metrics = [
    ["Registered student accounts", Number.isInteger(profileCount) ? profileCount : "Unavailable"],
    ["Students with enrollment records", distinctStudents],
    ["Enrollment records", registrations.length],
    ["Recorded paid enrollments", paid],
    ["Recorded pending payments", pending],
    ["Verified collected revenue", "Unavailable"],
    ["Listed batches", courses.length],
    ["Course materials", materials.length],
    ["Active coupons in period", coupons.filter((coupon) => coupon.active && coupon.validUntil >= today).length],
    ["New enquiries", enquiries.filter(pendingEnquiry).length],
    ["Mail activity (latest 200)", mail.length],
  ];
  const datasets = {
    registrations: ["Student enrollments", registrations, studentColumns],
    payments: ["Recorded payment activity", registrations, [
      ["Student", "studentName"], ["Status", "paymentStatus"], ["Amount", "amount", money],
      ["GST", "gstAmount", money], ["Discount", "discountAmount", money], ["Date", "createdAt", dateLabel],
    ]],
    courses: ["Batch enrollment", courses.map((batch) => ({ ...batch,
      enrollmentCount: registrations.filter((item) => item.courseId === batch.id).length,
    })), [["Batch", "title"], ["Start", "startDate"], ["Schedule", "schedule"], ["Enrollments", "enrollmentCount"]]],
    coupons: ["Coupon usage on enrollments", coupons.map((coupon) => ({ ...coupon,
      usage: registrations.filter((row) => row.couponCode === coupon.code).length,
    })), [["Code", "code"], ["Discount", "discountAmount", money], ["Valid through", "validUntil"], ["Recorded usage", "usage"]]],
    enquiries: ["Enquiry activity", enquiries, enquiryColumns],
    materials: ["Course materials", materials, [["Title", "title"], ["Module", "moduleTag"], ["Filename", "fileName"], ["Uploaded", "createdAt", dateLabel]]],
    mail: ["Mail activity (latest 200)", mail, mailColumns],
    summary: ["Platform summary", metrics.map(([label, value]) => ({ id: label, label, value })), [["Metric", "label"], ["Value", "value"]]],
  };
  const [title, rows, columns] = datasets[report];
  const reportRows = rows.filter((row) => columns.some(([, key]) => String(row[key] ?? "").toLowerCase().includes(reportSearch.trim().toLowerCase())));
  async function download(format) {
    setExportError("");
    try {
      const { exportAdminReport } = await import("./adminExports");
      await exportAdminReport({ format, title, period, columns, rows: reportRows });
    } catch (error) {
      setExportError(error.message || "Report download failed.");
    }
  }
  return <>
    {!reports && <div className="admin-kpis">{metrics.map(([name, value], index) => <div className="admin-card" key={name} style={{ "--entry-delay": `${index % 4 * 35}ms` }}>
      <span>{name}</span><strong>{value}</strong>
    </div>)}</div>}
    {reports && <section className="admin-card admin-report">
      <h2>Report preview</h2>
      <div className="admin-filters">
        <label>Report type<select value={report} onChange={(event) => setReport(event.target.value)}>
          {Object.entries(datasets).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <label>Filter report records<input type="search" value={reportSearch} onChange={(event) => setReportSearch(event.target.value)} /></label>
        <button type="button" onClick={() => download("pdf")}>PDF</button>
        <button type="button" onClick={() => download("xlsx")}>Excel</button>
        <button type="button" onClick={() => download("csv")}>CSV</button>
        <button type="button" onClick={() => window.print()}>Print report</button>
      </div>
      {exportError && <p role="alert">{exportError}</p>}
      <h3>{title}</h3>
      <p>{period.from || "All dates"} – {period.to || "Present"} · {reportRows.length} records</p>
      <AdminRecords rows={reportRows} columns={columns} />
      <table className="admin-print-table"><thead><tr>{columns.map(([label]) => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{reportRows.map((row) => <tr key={row.id}>{columns.map(([, key, format]) =>
          <td key={key}>{format ? format(row[key], row) : row[key]}</td>)}</tr>)}</tbody>
      </table>
    </section>}
    <div className="admin-chart-toolbar"><label>Trend interval <select value={grouping} onChange={(event) => setGrouping(event.target.value)}>
      <option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option>
    </select></label></div>
    <Suspense fallback={<p role="status">Loading analytics…</p>}><AdminCharts data={filtered} grouping={grouping} /></Suspense>
  </>;
}

export function AdminSettings({ user, onPassword }) {
  return <section className="admin-card"><h2>Administrator profile</h2>
    <p>{user.name} · {user.email}</p>
    <button type="button" onClick={onPassword}><KeyRound size={16} /> Change password</button>
  </section>;
}
