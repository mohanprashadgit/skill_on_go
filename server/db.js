import "dotenv/config";
import crypto from "node:crypto";
import pg from "pg";
import {
  INITIAL_COURSES,
  INITIAL_UPDATES,
} from "../src/data/seedData.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const [, salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  return derived.length === storedBuf.length && crypto.timingSafeEqual(derived, storedBuf);
}

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL DEFAULT 'vibe-coding',
      title TEXT NOT NULL,
      module_tag TEXT NOT NULL DEFAULT 'General',
      description TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      file_url TEXT NOT NULL DEFAULT '',
      external_url TEXT NOT NULL DEFAULT '',
      file_size INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      course_id TEXT NOT NULL DEFAULT 'vibe-coding',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      valid_until DATE NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons (UPPER(code));

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'AI',
      level TEXT NOT NULL DEFAULT 'Zero Coding Required',
      icon_key TEXT NOT NULL DEFAULT 'Sparkles',
      price INTEGER NOT NULL DEFAULT 4199,
      mode TEXT NOT NULL DEFAULT 'Live Online',
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      start_date TEXT NOT NULL DEFAULT '',
      session_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
      schedule TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
      meet_link TEXT NOT NULL DEFAULT '',
      seats_total INTEGER NOT NULL DEFAULT 30,
      seats_filled INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS updates (
      id TEXT PRIMARY KEY,
      badge TEXT NOT NULL DEFAULT 'Update',
      date TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL DEFAULT '',
      course_id TEXT NOT NULL,
      course_title TEXT NOT NULL,
      base_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
      coupon_code TEXT NOT NULL DEFAULT '',
      discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
      gst_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
      amount NUMERIC(10,2) NOT NULL,
      payment_id TEXT NOT NULL,
      order_id TEXT NOT NULL DEFAULT '',
      payment_mode TEXT NOT NULL DEFAULT 'razorpay',
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      student_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      college TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS invoice_number TEXT NOT NULL DEFAULT '';
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS base_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS coupon_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
    ALTER TABLE registrations ALTER COLUMN amount TYPE NUMERIC(10,2);

    CREATE INDEX IF NOT EXISTS idx_registrations_email ON registrations (LOWER(email));

    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT 'General',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS mail_logs (
      id TEXT PRIMARY KEY,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'general',
      provider TEXT NOT NULL DEFAULT 'server',
      status TEXT NOT NULL DEFAULT 'Logged',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Seed initial Admin account (sathishpask@gmail.com) with forced password change on first login
  const adminEmail = "sathishpask@gmail.com";
  const { rows: adminExists } = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = $1",
    [adminEmail],
  );
  if (adminExists.length === 0) {
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, must_change_password)
       VALUES ($1, $2, $3, $4, 'admin', TRUE)`,
      ["usr_admin_sathish", "Sathish Kumar P A", adminEmail, hashPassword("Sathish")],
    );
  }

  // Seed NEWYEAR27 coupon (₹500 off, valid till 31.12.2026)
  await pool.query(
    `INSERT INTO coupons (id, code, course_id, discount_amount, valid_until, active)
     VALUES ('cpn_newyear27', 'NEWYEAR27', 'vibe-coding', 500, '2026-12-31', TRUE)
     ON CONFLICT (code) DO NOTHING`,
  );

  // Seed initial courses if empty
  const { rows: courseCount } = await pool.query("SELECT COUNT(*)::int AS cnt FROM courses");
  if (courseCount[0].cnt === 0) {
    for (const c of INITIAL_COURSES) {
      await pool.query(
        `INSERT INTO courses (
          id, title, category, level, icon_key, price, mode, featured,
          start_date, session_dates, schedule, summary, outcomes,
          meet_link, seats_total, seats_filled
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (id) DO NOTHING`,
        [
          c.id,
          c.title,
          c.category,
          c.level,
          c.iconKey,
          c.price,
          c.mode,
          Boolean(c.featured),
          c.startDate,
          JSON.stringify(c.sessionDates || []),
          c.schedule,
          c.summary,
          JSON.stringify(c.outcomes || []),
          c.meetLink || "",
          c.seatsTotal || 30,
          c.seatsFilled || 0,
        ],
      );
    }
  }

  // Seed initial updates if empty
  const { rows: updCount } = await pool.query("SELECT COUNT(*)::int AS cnt FROM updates");
  if (updCount[0].cnt === 0) {
    for (const u of INITIAL_UPDATES) {
      await pool.query(
        `INSERT INTO updates (id, badge, date, title, body)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
        [u.id, u.badge, u.date, u.title, u.body],
      );
    }
  }
}

export function mapCourseRow(r) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    level: r.level,
    iconKey: r.icon_key,
    price: r.price,
    mode: r.mode,
    featured: r.featured,
    startDate: r.start_date,
    sessionDates: r.session_dates || [],
    schedule: r.schedule,
    summary: r.summary,
    outcomes: r.outcomes || [],
    meetLink: r.meet_link,
    seatsTotal: r.seats_total,
    seatsFilled: r.seats_filled,
  };
}
