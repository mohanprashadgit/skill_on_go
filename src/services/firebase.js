import {
  INITIAL_COURSES,
  INITIAL_UPDATES,
  INITIAL_CERTIFICATES,
} from "../data/seedData";

export const isFirebaseConfigured = true; // Backend PostgreSQL API active on VPS

const LS_PREFIX = "skillongo_db_";

function lsRead(key, fallback) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function lsWrite(key, data) {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `API error ${res.status}`);
  }
  return res.json();
}

export const dbService = {
  // ---------- COURSES ----------
  async getCourses() {
    try {
      return await apiJson("./api/courses");
    } catch {
      return lsRead("courses", INITIAL_COURSES);
    }
  },

  async saveCourse(course) {
    try {
      return await apiJson("./api/courses", {
        method: "POST",
        body: JSON.stringify(course),
      });
    } catch {
      const id = course.id || uid("course");
      const payload = { ...course, id };
      const list = lsRead("courses", INITIAL_COURSES);
      const idx = list.findIndex((c) => c.id === id);
      if (idx >= 0) list[idx] = payload;
      else list.unshift(payload);
      lsWrite("courses", list);
      return payload;
    }
  },

  // ---------- UPDATES ----------
  async getUpdates() {
    try {
      return await apiJson("./api/updates");
    } catch {
      return lsRead("updates", INITIAL_UPDATES);
    }
  },

  async addUpdate(update) {
    try {
      return await apiJson("./api/updates", {
        method: "POST",
        body: JSON.stringify(update),
      });
    } catch {
      const payload = { ...update, id: uid("upd"), createdAt: new Date().toISOString() };
      const list = lsRead("updates", INITIAL_UPDATES);
      list.unshift(payload);
      lsWrite("updates", list);
      return payload;
    }
  },

  async deleteUpdate(id) {
    try {
      await apiJson(`./api/updates/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      const list = lsRead("updates", INITIAL_UPDATES).filter((u) => u.id !== id);
      lsWrite("updates", list);
    }
  },

  // ---------- REGISTRATIONS ----------
  async getRegistrations() {
    try {
      return await apiJson("./api/registrations");
    } catch {
      return lsRead("registrations", []);
    }
  },

  async getRegistrationsByEmail(email) {
    const clean = email.trim().toLowerCase();
    try {
      return await apiJson(`./api/registrations?email=${encodeURIComponent(clean)}`);
    } catch {
      return lsRead("registrations", []).filter((r) => r.email.toLowerCase() === clean);
    }
  },

  async createRegistration(reg) {
    try {
      return await apiJson("./api/registrations", {
        method: "POST",
        body: JSON.stringify(reg),
      });
    } catch {
      const payload = {
        ...reg,
        email: reg.email.trim().toLowerCase(),
        id: uid("reg"),
        createdAt: new Date().toISOString(),
      };
      const list = lsRead("registrations", []);
      list.unshift(payload);
      lsWrite("registrations", list);
      return payload;
    }
  },

  // ---------- ENQUIRIES ----------
  async getEnquiries() {
    try {
      return await apiJson("./api/enquiries");
    } catch {
      return lsRead("enquiries", []);
    }
  },

  async createEnquiry(enquiry) {
    try {
      return await apiJson("./api/enquiries", {
        method: "POST",
        body: JSON.stringify(enquiry),
      });
    } catch {
      const payload = {
        ...enquiry,
        id: uid("enq"),
        status: "New",
        createdAt: new Date().toISOString(),
      };
      const list = lsRead("enquiries", []);
      list.unshift(payload);
      lsWrite("enquiries", list);
      return payload;
    }
  },

  async updateEnquiryStatus(id, status) {
    try {
      await apiJson(`./api/enquiries/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
    } catch {
      const list = lsRead("enquiries", []).map((e) =>
        e.id === id ? { ...e, status } : e,
      );
      lsWrite("enquiries", list);
    }
  },

  // ---------- CERTIFICATES ----------
  async getCertificates() {
    try {
      return await apiJson("./api/certificates");
    } catch {
      return lsRead("certificates", INITIAL_CERTIFICATES);
    }
  },

  async verifyCertificate(certId) {
    const clean = certId.trim().toUpperCase();
    try {
      return await apiJson(`./api/certificates/${encodeURIComponent(clean)}`);
    } catch {
      const all = await this.getCertificates();
      return all.find((c) => c.id.toUpperCase() === clean) || null;
    }
  },

  async issueCertificate(cert) {
    try {
      return await apiJson("./api/certificates", {
        method: "POST",
        body: JSON.stringify(cert),
      });
    } catch {
      const payload = {
        ...cert,
        id: cert.id.trim().toUpperCase(),
        status: "Valid",
        issuedDate: cert.issuedDate || new Date().toISOString().slice(0, 10),
      };
      const list = lsRead("certificates", INITIAL_CERTIFICATES);
      const idx = list.findIndex((c) => c.id === payload.id);
      if (idx >= 0) list[idx] = payload;
      else list.unshift(payload);
      lsWrite("certificates", list);
      return payload;
    }
  },

  // ---------- MAIL LOGS ----------
  async getMailLogs() {
    try {
      return await apiJson("./api/mail-logs");
    } catch {
      return lsRead("mailLogs", []);
    }
  },

  async logMail(entry) {
    try {
      return await apiJson("./api/mail", {
        method: "POST",
        body: JSON.stringify(entry),
      });
    } catch {
      const payload = { ...entry, id: uid("mail"), createdAt: new Date().toISOString() };
      const list = lsRead("mailLogs", []);
      list.unshift(payload);
      lsWrite("mailLogs", list);
      return payload;
    }
  },
};
