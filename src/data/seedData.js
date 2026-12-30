export const CONTACT_EMAIL = "skillongoo@gmail.com";
export const LOCATION = "Thoothukudi, Tamil Nadu";

export const GST_RATE = 0.18;

export function calculateFeeBreakdown(basePrice, discountAmount = 0) {
  const base = Number(basePrice) || 4199;
  const discount = Math.max(0, Math.min(base, Number(discountAmount) || 0));
  const taxable = Math.round((base - discount) * 100) / 100;
  const gst = Math.round(taxable * GST_RATE * 100) / 100;
  const total = Math.round((taxable + gst) * 100) / 100;
  return { base, discount, taxable, gst, total };
}

export const INITIAL_COURSES = [
  {
    id: "vibe-coding",
    title: "Vibe Coding — Build & Ship with AI",
    category: "AI",
    level: "Zero Coding Required",
    iconKey: "Sparkles",
    price: 4199,
    originalPrice: 7999,
    mode: "Live Online",
    featured: true,
    startDate: "17 Jan",
    sessionDates: [
      "17 Jan (Sun)",
      "23 Jan (Sat)",
      "24 Jan (Sun)",
      "30 Jan (Sat)",
      "31 Jan (Sun)",
      "6 Feb (Sat)",
      "7 Feb (Sun)",
    ],
    schedule: "Sat 6:00 – 7:30 PM & Sun 2:00 – 3:30 PM IST",
    summary:
      "Go from zero coding knowledge to shipping a live full-stack web app (React + Supabase + Vercel) and a Flutter mobile prototype using Google Antigravity.",
    outcomes: [
      "Build & deploy a real full-stack Smart Expense Tracker with user login",
      "Master Google Antigravity, Prompt Engineering, React, Tailwind & Supabase",
      "Bonus: Build your first Flutter mobile app prototype + 10 recorded videos",
    ],
    meetLink: "https://meet.google.com/skillongo-vibe-coding",
    seatsTotal: 30,
    seatsFilled: 12,
  },
];

export const INITIAL_UPDATES = [
  {
    id: "upd-vibe-jan",
    badge: "Limited Time Offer",
    date: "Starts 17 Jan",
    title: "Vibe Coding Live Cohort — ₹4,199 (Was ₹7,999, excl. GST)",
    body: "7 live online sessions on 17, 23, 24, 30, 31 Jan & 6, 7 Feb. Saturdays 6:00–7:30 PM & Sundays 2:00–3:30 PM IST. Includes 10 bonus recorded classes!",
    createdAt: new Date().toISOString(),
  },
  {
    id: "upd-prerecorded",
    badge: "Bonus Included",
    date: "Before Day 1",
    title: "Windows Setup & GitHub Videos Sent Before Class 1",
    body: "Enrolled students receive prerecorded setup guides in advance so we start building your first live AI app right on Day 1.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "upd-colleges",
    badge: "Colleges",
    date: "2027 Batch",
    title: "Campus Vibe Coding Bootcamps Open for Colleges",
    body: "Departments can book custom hands-on AI app-building workshops led by Prof. Sathish Kumar P A.",
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_CERTIFICATES = [];
