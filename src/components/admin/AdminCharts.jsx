import React, { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const colors = ["#7858ec", "#38a4d7", "#159a75", "#e3a13a", "#e3737d", "#a68cf2"];

function trend(rows, grouping) {
  const counts = new Map();
  for (const { createdAt } of rows) {
    const date = new Date(createdAt);
    if (!createdAt || !Number.isFinite(date.getTime())) continue;
    if (grouping === "month") date.setUTCDate(1);
    if (grouping === "week") date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const period = date.toISOString().slice(0, 10);
    counts.set(period, (counts.get(period) || 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([period, count]) => ({ period, count }));
}

function totals(rows, valueFor) {
  const counts = new Map();
  rows.forEach((row) => {
    const label = valueFor(row) || "Unknown";
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function ChartCard({ title, caption, empty, children }) {
  return <section className="admin-card admin-chart"><h2>{title}</h2>
    <p>{caption}</p>
    {empty ? <p className="admin-empty">No records for the selected period.</p> : children}
  </section>;
}

const axis = { fill: "var(--admin-muted)", fontSize: 11 };
const tooltipStyle = { background: "var(--admin-card)", color: "var(--admin-ink)", border: "1px solid var(--admin-border)", borderRadius: 8 };
const chartMotion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

function TrendChart({ title, caption, rows, grouping, color, bars = false }) {
  const data = useMemo(() => trend(rows, grouping), [rows, grouping]);
  const Plot = bars ? BarChart : LineChart;
  const Series = bars ? Bar : Line;
  return <ChartCard title={title} caption={caption} empty={!data.length}>
    <div className="admin-plot"><ResponsiveContainer width="100%" height="100%">
      <Plot data={data} margin={{ left: -16, right: 10, top: 10 }}>
        <CartesianGrid stroke="var(--admin-border)" vertical={false} />
        <XAxis dataKey="period" tick={axis} minTickGap={20} tickFormatter={(period) => period.slice(5)} />
        <YAxis tick={axis} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--admin-accent-soft)", opacity: .5 }} />
        <Series dataKey="count" name="Records" type="monotone" stroke={color} fill={color} strokeWidth={2}
          isAnimationActive={chartMotion()} animationDuration={300} radius={[5, 5, 0, 0]} />
      </Plot>
    </ResponsiveContainer></div>
  </ChartCard>;
}

export default function AdminCharts({ data, grouping }) {
  const [hidden, setHidden] = useState([]);
  const payment = totals(data.registrations, ({ paymentStatus }) => {
    const known = /^(paid|pending|failed|refunded)\b/i.exec(paymentStatus || "")?.[1];
    return known ? known.charAt(0).toUpperCase() + known.slice(1).toLowerCase() : paymentStatus;
  }).map((item, index) => ({ ...item, color: colors[index % colors.length] }));
  const chartPayment = payment.filter((item) => !hidden.includes(item.name));
  const courses = new Map(data.courses.map((course) => [course.id, course.title]));
  const batches = totals(data.registrations, ({ courseId, courseTitle }) => courses.get(courseId) || courseTitle);
  const couponUsage = totals(data.registrations.filter((row) => row.couponCode), (row) => row.couponCode);
  return <div className="admin-charts">
    <TrendChart title="Student enrollment" caption={`${data.registrations.length} enrollment records · dates in UTC`}
      rows={data.registrations} grouping={grouping} color={colors[0]} bars />
    <ChartCard title="Payment status" caption="Statuses recorded on registrations" empty={!payment.length}>
      <div className="admin-plot"><ResponsiveContainer width="100%" height="100%">
        <PieChart><Pie data={chartPayment} dataKey="value" nameKey="name" innerRadius="47%" outerRadius="75%"
          isAnimationActive={chartMotion()} animationDuration={300}>
          {chartPayment.map((item) => <Cell key={item.name} fill={item.color} />)}
        </Pie><Tooltip contentStyle={tooltipStyle} /></PieChart>
      </ResponsiveContainer></div>
      <div className="admin-legend">{payment.map((item) => <button type="button" key={item.name}
        aria-pressed={!hidden.includes(item.name)}
        onClick={() => setHidden((current) => current.includes(item.name) ? current.filter((name) => name !== item.name) : [...current, item.name])}>
        <i style={{ background: item.color }} />{item.name} · {item.value}
      </button>)}</div>
    </ChartCard>
    <ChartCard title="Batch performance" caption="Enrollment records by course or batch" empty={!batches.length}>
      <div className="admin-plot"><ResponsiveContainer width="100%" height="100%">
        <BarChart data={batches} layout="vertical" margin={{ right: 14 }}>
          <XAxis type="number" allowDecimals={false} tick={axis} />
          <YAxis type="category" dataKey="name" width={98} tick={axis} tickFormatter={(value) => value.length > 16 ? value.slice(0, 15) + "…" : value} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" name="Enrollments" fill={colors[1]} isAnimationActive={chartMotion()} animationDuration={300} />
        </BarChart>
      </ResponsiveContainer></div>
    </ChartCard>
    <ChartCard title="Verified revenue" caption="Payment reconciliation">
      <p className="admin-empty">Verified capture and refund records are unavailable. Registration amounts alone cannot establish collected revenue.</p>
    </ChartCard>
    <TrendChart title="Enquiry activity" caption={`${data.enquiries.length} enquiries · dates in UTC`}
      rows={data.enquiries} grouping={grouping} color={colors[2]} />
    <TrendChart title="Email activity" caption="Latest 200 log entries · delivery confirmation unavailable"
      rows={data.mail} grouping={grouping} color={colors[3]} />
    <ChartCard title="Coupon activity" caption="Coupon codes recorded on enrollments" empty={!couponUsage.length}>
      <div className="admin-plot"><ResponsiveContainer width="100%" height="100%">
        <BarChart data={couponUsage}><XAxis dataKey="name" tick={axis} /><YAxis allowDecimals={false} tick={axis} />
          <Tooltip contentStyle={tooltipStyle} /><Legend />
          <Bar dataKey="value" name="Recorded uses" fill={colors[4]} isAnimationActive={chartMotion()} animationDuration={300} />
        </BarChart>
      </ResponsiveContainer></div>
    </ChartCard>
  </div>;
}
