import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Razorpay from "razorpay";
import nodemailer from "nodemailer";
import multer from "multer";
import { pool, initDatabase, mapCourseRow, hashPassword, verifyPassword } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, "../dist");
const uploadDir = path.resolve(__dirname, "../uploads");

fs.mkdirSync(uploadDir, { recursive: true });

const app = express();
app.use(express.json({ limit: "2mb" }));

const PORT = Number(process.env.PORT) || 4000;
const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash("sha256").update(process.env.DATABASE_URL || "skillongo_secret").digest("hex");

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ---------- SIGNED SESSION TOKENS ----------
function createToken(payload) {
  const data = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 3600 * 1000 }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getAuthUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  return verifyToken(token);
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Please log in to continue." });
  req.user = user;
  return next();
}

function requireAdminForAdminAccount(req, res, next) {
  return req.user.role === "admin" ? requireAdmin(req, res, next) : next();
}

async function requireAdmin(req, res, next) {
  const user = getAuthUser(req);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required." });
  }
  try {
    const { rows } = await pool.query("SELECT role, must_change_password FROM users WHERE id = $1", [user.id]);
    if (rows[0]?.role !== "admin" || rows[0].must_change_password) {
      return res.status(403).json({ error: "An active administrator account is required." });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(503).json({ error: "Could not verify administrator access." });
  }
}

// ---------- MULTER UPLOAD CONFIG ----------
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${safeName}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
});

// Optional SMTP transporter
let mailTransporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  mailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// ---------- HEALTH ----------
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "postgresql" });
  } catch (err) {
    res.status(500).json({ status: "error", error: err.message });
  }
});

// ---------- AUTH ENDPOINTS ----------
app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const { rows } = await pool.query("SELECT * FROM users WHERE LOWER(email) = $1", [email]);
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const u = rows[0];
    const token = createToken({ id: u.id, email: u.email, role: u.role, name: u.name });
    return res.json({
      token,
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        mustChangePassword: Boolean(u.must_change_password),
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!name || !email || password.length < 6) {
      return res
        .status(400)
        .json({ error: "Enter name, valid email, and password (min 6 characters)." });
    }
    const { rows: exists } = await pool.query("SELECT id FROM users WHERE LOWER(email) = $1", [
      email,
    ]);
    if (exists.length) {
      return res.status(409).json({ error: "An account with this email already exists. Please sign in." });
    }
    const id = uid("usr");
    const passwordHash = hashPassword(password);
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, must_change_password)
       VALUES ($1, $2, $3, $4, 'student', FALSE)`,
      [id, name, email, passwordHash],
    );
    const token = createToken({ id, email, role: "student", name });
    return res.json({
      token,
      user: { id, name, email, role: "student", mustChangePassword: false },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/change-password", requireAuth, async (req, res) => {
  try {
    const newPassword = String(req.body?.newPassword || "");
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters long." });
    }
    const newHash = hashPassword(newPassword);
    const { rows } = await pool.query(
      `UPDATE users
       SET password_hash = $1, must_change_password = FALSE
       WHERE id = $2
       RETURNING id, name, email, role, must_change_password`,
      [newHash, req.user.id],
    );
    if (!rows.length) return res.status(404).json({ error: "User not found." });
    const u = rows[0];
    return res.json({
      updated: true,
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        mustChangePassword: Boolean(u.must_change_password),
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, email, role, must_change_password FROM users WHERE id = $1",
      [req.user.id],
    );
    if (!rows.length) return res.status(401).json({ error: "Session expired." });
    const u = rows[0];
    return res.json({
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        mustChangePassword: Boolean(u.must_change_password),
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------- COURSE MATERIALS (ADMIN UPLOAD + STUDENT ACCESS) ----------
app.get("/api/materials", requireAuth, requireAdminForAdminAccount, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      // Check if student is registered for any course
      const { rows: regs } = await pool.query(
        "SELECT id FROM registrations WHERE LOWER(email) = $1 LIMIT 1",
        [req.user.email.toLowerCase()],
      );
      if (regs.length === 0) {
        return res.json([]);
      }
    }
    const { rows } = await pool.query("SELECT * FROM materials ORDER BY created_at DESC");
    return res.json(
      rows.map((r) => ({
        id: r.id,
        courseId: r.course_id,
        title: r.title,
        moduleTag: r.module_tag,
        description: r.description,
        fileName: r.file_name,
        fileUrl: r.file_url,
        externalUrl: r.external_url,
        fileSize: r.file_size,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/materials", requireAdmin, upload.single("file"), async (req, res) => {
  try {
    const title = String(req.body?.title || "").trim();
    const moduleTag = String(req.body?.moduleTag || "General").trim();
    const description = String(req.body?.description || "").trim();
    const externalUrl = String(req.body?.externalUrl || "").trim();
    const courseId = String(req.body?.courseId || "vibe-coding").trim();

    if (!title) {
      return res.status(400).json({ error: "Material title is required." });
    }
    if (!req.file && !externalUrl) {
      return res.status(400).json({ error: "Please attach a file or provide a resource link." });
    }

    const id = uid("mat");
    const fileName = req.file ? req.file.originalname : "";
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : "";
    const fileSize = req.file ? req.file.size : 0;

    const { rows } = await pool.query(
      `INSERT INTO materials (id, course_id, title, module_tag, description, file_name, file_url, external_url, file_size)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [id, courseId, title, moduleTag, description, fileName, fileUrl, externalUrl, fileSize],
    );
    const r = rows[0];
    return res.json({
      id: r.id,
      courseId: r.course_id,
      title: r.title,
      moduleTag: r.module_tag,
      description: r.description,
      fileName: r.file_name,
      fileUrl: r.file_url,
      externalUrl: r.external_url,
      fileSize: r.file_size,
      createdAt: r.created_at,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/api/materials/:id", requireAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query("DELETE FROM materials WHERE id = $1 RETURNING file_url", [
      req.params.id,
    ]);
    if (rows[0]?.file_url) {
      const localFile = path.join(uploadDir, path.basename(rows[0].file_url));
      fs.unlink(localFile, () => {});
    }
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------- COUPONS ----------
function getTodayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

app.post("/api/coupons/validate", async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const courseId = String(req.body?.courseId || "vibe-coding").trim();
    if (!code) return res.status(400).json({ valid: false, error: "Enter a coupon code." });

    const { rows } = await pool.query(
      "SELECT * FROM coupons WHERE UPPER(code) = $1 LIMIT 1",
      [code],
    );
    if (!rows.length || !rows[0].active) {
      return res.status(400).json({ valid: false, error: "Invalid or inactive coupon code." });
    }
    const c = rows[0];
    if (c.course_id !== "all" && c.course_id !== courseId) {
      return res
        .status(400)
        .json({ valid: false, error: "This coupon is not valid for the selected course." });
    }
    const validUntil = new Date(c.valid_until).toISOString().slice(0, 10);
    const todayIST = getTodayIST();
    if (todayIST > validUntil) {
      return res
        .status(400)
        .json({ valid: false, error: `Coupon ${c.code} expired on ${validUntil}.` });
    }
    return res.json({
      valid: true,
      code: c.code,
      courseId: c.course_id,
      discountAmount: Number(c.discount_amount),
      validUntil,
    });
  } catch (err) {
    return res.status(500).json({ valid: false, error: err.message });
  }
});

app.get("/api/coupons", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM coupons ORDER BY created_at DESC");
    return res.json(
      rows.map((c) => ({
        id: c.id,
        code: c.code,
        courseId: c.course_id,
        discountAmount: Number(c.discount_amount),
        validUntil: new Date(c.valid_until).toISOString().slice(0, 10),
        active: Boolean(c.active),
        createdAt: c.created_at,
      })),
    );
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/coupons", requireAdmin, async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const courseId = String(req.body?.courseId || "vibe-coding").trim();
    const discountAmount = Number(req.body?.discountAmount) || 0;
    const validUntil = String(req.body?.validUntil || "").trim();
    const active = req.body?.active !== false;

    if (!code || discountAmount <= 0 || !validUntil) {
      return res
        .status(400)
        .json({ error: "Coupon code, positive discount amount, and expiry date are required." });
    }

    const id = uid("cpn");
    const { rows } = await pool.query(
      `INSERT INTO coupons (id, code, course_id, discount_amount, valid_until, active)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (code) DO UPDATE SET
         course_id = EXCLUDED.course_id,
         discount_amount = EXCLUDED.discount_amount,
         valid_until = EXCLUDED.valid_until,
         active = EXCLUDED.active
       RETURNING *`,
      [id, code, courseId, Math.round(discountAmount), validUntil, active],
    );
    const c = rows[0];
    return res.json({
      id: c.id,
      code: c.code,
      courseId: c.course_id,
      discountAmount: Number(c.discount_amount),
      validUntil: new Date(c.valid_until).toISOString().slice(0, 10),
      active: Boolean(c.active),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/api/coupons/:id", requireAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM coupons WHERE id = $1", [req.params.id]);
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------- RAZORPAY: CREATE ORDER ----------
app.post("/api/create-order", async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(401).json({ error: "Razorpay credentials not configured." });
  }

  const amount = Number(req.body?.amount);
  const currency = req.body?.currency || "INR";
  const receipt = req.body?.receipt || `rcpt_${Date.now()}`;

  if (!Number.isFinite(amount) || amount < 100) {
    return res.status(400).json({ error: "Amount must be at least 100 paise (₹1)." });
  }

  try {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency,
      receipt,
    });
    return res.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    const status = err?.statusCode === 401 ? 401 : 500;
    return res.status(status).json({
      error: err?.error?.description || err?.message || "Failed to create Razorpay order.",
    });
  }
});

// ---------- RAZORPAY: VERIFY PAYMENT ----------
app.post("/api/verify-payment", (req, res) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(401).json({ verified: false, error: "Razorpay secret not configured." });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      verified: false,
      error: "Missing required payment verification fields.",
    });
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const sigBuf = Buffer.from(String(razorpay_signature), "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

  if (!valid) {
    return res.status(400).json({ verified: false, error: "Invalid payment signature." });
  }

  return res.json({
    verified: true,
    order_id: razorpay_order_id,
    payment_id: razorpay_payment_id,
  });
});

// ---------- COURSES ----------
app.get("/api/courses", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM courses ORDER BY featured DESC, created_at ASC",
    );
    const user = getAuthUser(req);
    const enrolled = new Set();
    let admin = false;
    if (user?.role === "admin") {
      const account = await pool.query("SELECT role, must_change_password FROM users WHERE id = $1", [user.id]);
      admin = account.rows[0]?.role === "admin" && !account.rows[0].must_change_password;
    } else if (user?.role === "student") {
      const registrations = await pool.query("SELECT course_id FROM registrations WHERE LOWER(email) = $1", [user.email.toLowerCase()]);
      registrations.rows.forEach(({ course_id }) => enrolled.add(course_id));
    }
    res.set("Cache-Control", "private, no-store");
    res.json(rows.map((row) => ({
      ...mapCourseRow(row),
      meetLink: admin || enrolled.has(row.id) ? row.meet_link : "",
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/courses", requireAdmin, async (req, res) => {
  try {
    const c = req.body || {};
    const id = c.id || uid("course");
    await pool.query(
      `INSERT INTO courses (
        id, title, category, level, icon_key, price, mode, featured,
        start_date, session_dates, schedule, summary, outcomes,
        meet_link, seats_total, seats_filled
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        category = EXCLUDED.category,
        level = EXCLUDED.level,
        price = EXCLUDED.price,
        start_date = EXCLUDED.start_date,
        session_dates = EXCLUDED.session_dates,
        schedule = EXCLUDED.schedule,
        summary = EXCLUDED.summary,
        outcomes = EXCLUDED.outcomes,
        meet_link = EXCLUDED.meet_link,
        seats_total = EXCLUDED.seats_total,
        seats_filled = EXCLUDED.seats_filled`,
      [
        id,
        c.title || "Untitled Course",
        c.category || "AI",
        c.level || "Zero Coding Required",
        c.iconKey || "Sparkles",
        Number(c.price) || 4199,
        c.mode || "Live Online",
        Boolean(c.featured),
        c.startDate || "",
        JSON.stringify(c.sessionDates || []),
        c.schedule || "",
        c.summary || "",
        JSON.stringify(c.outcomes || []),
        c.meetLink || "",
        Number(c.seatsTotal) || 30,
        Number(c.seatsFilled) || 0,
      ],
    );
    const { rows } = await pool.query("SELECT * FROM courses WHERE id = $1", [id]);
    res.json(mapCourseRow(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- UPDATES ----------
app.get("/api/updates", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM updates ORDER BY created_at DESC");
    res.json(
      rows.map((r) => ({
        id: r.id,
        badge: r.badge,
        date: r.date,
        title: r.title,
        body: r.body,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/updates", requireAdmin, async (req, res) => {
  try {
    const u = req.body || {};
    const id = uid("upd");
    const { rows } = await pool.query(
      `INSERT INTO updates (id, badge, date, title, body)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [id, u.badge || "Update", u.date || "", u.title, u.body || ""],
    );
    const r = rows[0];
    res.json({
      id: r.id,
      badge: r.badge,
      date: r.date,
      title: r.title,
      body: r.body,
      createdAt: r.created_at,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/updates/:id", requireAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM updates WHERE id = $1", [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- REGISTRATIONS ----------
app.get("/api/admin/student-count", requireAdmin, async (req, res) => {
  const from = req.query.from || null;
  const to = req.query.to || null;
  const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  if ((from && !isDate(from)) || (to && !isDate(to)) || (from && to && from > to)) {
    return res.status(400).json({ error: "Invalid date range." });
  }
  try {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS count FROM users WHERE role = 'student'
       AND ($1::date IS NULL OR created_at >= ($1::timestamp AT TIME ZONE 'UTC'))
       AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'UTC'))`,
      [from, to],
    );
    res.set("Cache-Control", "private, no-store");
    return res.json(rows[0]);
  } catch {
    return res.status(500).json({ error: "Student account count unavailable." });
  }
});

app.get("/api/registrations", requireAuth, requireAdminForAdminAccount, async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const { rows } = isAdmin
      ? await pool.query("SELECT * FROM registrations ORDER BY created_at DESC")
      : await pool.query(
          "SELECT * FROM registrations WHERE LOWER(email) = $1 ORDER BY created_at DESC",
          [req.user.email.toLowerCase()],
        );

    res.json(
      rows.map((r) => ({
        id: r.id,
        invoiceNumber: r.invoice_number || `INV-${r.id.slice(-6).toUpperCase()}`,
        courseId: r.course_id,
        courseTitle: r.course_title,
        baseAmount: Number(r.base_amount) || Number(r.amount),
        couponCode: r.coupon_code || "",
        discountAmount: Number(r.discount_amount) || 0,
        gstAmount: Number(r.gst_amount) || 0,
        amount: Number(r.amount),
        paymentId: r.payment_id,
        orderId: r.order_id,
        paymentMode: r.payment_mode,
        paymentStatus: r.payment_status,
        studentName: r.student_name,
        email: r.email,
        phone: r.phone,
        college: r.college,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/registrations", async (req, res) => {
  try {
    const r = req.body || {};
    const id = uid("reg");
    const invoiceNumber =
      r.invoiceNumber || `INV-SOG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const email = String(r.email || "").trim().toLowerCase();
    const { rows } = await pool.query(
      `INSERT INTO registrations (
        id, invoice_number, course_id, course_title,
        base_amount, coupon_code, discount_amount, gst_amount, amount,
        payment_id, order_id, payment_mode, payment_status,
        student_name, email, phone, college
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [
        id,
        invoiceNumber,
        r.courseId || "vibe-coding",
        r.courseTitle || "",
        Number(r.baseAmount) || Number(r.amount) || 0,
        String(r.couponCode || "").toUpperCase(),
        Number(r.discountAmount) || 0,
        Number(r.gstAmount) || 0,
        Number(r.amount) || 0,
        r.paymentId || "",
        r.orderId || "",
        r.paymentMode || "razorpay",
        r.paymentStatus || "Paid",
        r.studentName || "",
        email,
        r.phone || "",
        r.college || "",
      ],
    );
    await pool.query(
      "UPDATE courses SET seats_filled = seats_filled + 1 WHERE id = $1",
      [r.courseId || "vibe-coding"],
    );
    const saved = rows[0];
    res.json({
      id: saved.id,
      invoiceNumber: saved.invoice_number,
      courseId: saved.course_id,
      courseTitle: saved.course_title,
      baseAmount: Number(saved.base_amount),
      couponCode: saved.coupon_code,
      discountAmount: Number(saved.discount_amount),
      gstAmount: Number(saved.gst_amount),
      amount: Number(saved.amount),
      paymentId: saved.payment_id,
      orderId: saved.order_id,
      paymentMode: saved.payment_mode,
      paymentStatus: saved.payment_status,
      studentName: saved.student_name,
      email: saved.email,
      phone: saved.phone,
      college: saved.college,
      createdAt: saved.created_at,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- ENQUIRIES ----------
app.get("/api/enquiries", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM enquiries ORDER BY created_at DESC");
    res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        topic: r.topic,
        message: r.message,
        status: r.status,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/enquiries/:id", requireAdmin, async (req, res) => {
  const { status } = req.body || {};
  if (!["New", "Replied", "Resolved"].includes(status)) {
    return res.status(400).json({ error: "Invalid enquiry status." });
  }
  try {
    const result = await pool.query("UPDATE enquiries SET status = $1 WHERE id = $2", [status, req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Enquiry not found." });
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Could not update enquiry status." });
  }
});

app.post("/api/enquiries", async (req, res) => {
  try {
    const e = req.body || {};
    const id = uid("enq");
    const { rows } = await pool.query(
      `INSERT INTO enquiries (id, name, email, phone, topic, message, status)
       VALUES ($1,$2,$3,$4,$5,$6,'New') RETURNING *`,
      [id, e.name || "", e.email || "", e.phone || "", e.topic || "General", e.message || ""],
    );
    const r = rows[0];
    res.json({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      topic: r.topic,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/enquiries/:id", requireAdmin, async (req, res) => {
  try {
    await pool.query("UPDATE enquiries SET status = $1 WHERE id = $2", [
      req.body?.status || "Resolved",
      req.params.id,
    ]);
    res.json({ updated: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- MAIL LOGS & SMTP ----------
app.get("/api/mail-logs", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM mail_logs ORDER BY created_at DESC LIMIT 200");
    res.json(
      rows.map((r) => ({
        id: r.id,
        to: r.recipient,
        subject: r.subject,
        message: r.message,
        type: r.type,
        provider: r.provider,
        status: r.status,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/mail", async (req, res) => {
  const { to, subject, message, type = "general" } = req.body || {};
  let provider = "vps-log";
  let status = "Logged (Configure SMTP_* in .env to send)";

  if (mailTransporter && to) {
    try {
      await mailTransporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        text: message,
      });
      provider = "smtp";
      status = "Sent";
    } catch (err) {
      provider = "smtp";
      status = `SMTP Error: ${err.message}`;
    }
  }

  try {
    const id = uid("mail");
    await pool.query(
      `INSERT INTO mail_logs (id, recipient, subject, message, type, provider, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, to || "", subject || "", message || "", type, provider, status],
    );
    res.json({ id, provider, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- SERVE UPLOADED MATERIALS & STATIC FRONTEND ----------
app.get(/^\/admin\/$/, (_req, res) => res.redirect("/admin"));
app.use("/uploads", express.static(uploadDir));
app.use(express.static(distDir));
app.use((_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

initDatabase()
  .then(() => {
    app.listen(PORT, "127.0.0.1", () => {
      console.log(`SkillOnGo server listening on http://127.0.0.1:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize PostgreSQL database:", err);
    process.exit(1);
  });
