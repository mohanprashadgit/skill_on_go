import { dbService } from "./firebase";

const TOKEN_KEY = "skillongo_auth_token";
const DEMO_ADMIN_EMAIL = "sathishpask@gmail.com";
const DEMO_ADMIN_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || "skillongo-admin";
const DEMO_ADMIN_PWD_KEY = "skillongo_demo_admin_pwd";
const DEMO_USERS_KEY = "skillongo_demo_users";
const DEMO_MATERIALS_KEY = "skillongo_demo_materials";
const DEMO_COUPONS_KEY = "skillongo_demo_coupons";

function readDemoStore(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeDemoStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

function getDemoUserFromToken(token) {
  if (!token || !token.startsWith("demo:")) return null;
  const email = token.slice(5);
  if (email === DEMO_ADMIN_EMAIL) {
    return {
      id: "usr_admin_sathish",
      name: "Sathish Kumar P A",
      email: DEMO_ADMIN_EMAIL,
      role: "admin",
      mustChangePassword: false,
    };
  }
  const users = readDemoStore(DEMO_USERS_KEY, []);
  const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  return found ? { id: found.id, name: found.name, email: found.email, role: "student", mustChangePassword: false } : null;
}

async function handleDemoApi(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const cleanPath = url.replace(/^\./, "");
  const token = getToken();
  const currentUser = getDemoUserFromToken(token);

  let body = {};
  if (options.body instanceof FormData) {
    body = Object.fromEntries(options.body.entries());
    const file = options.body.get("file");
    if (file && typeof file === "object" && file.name) {
      body.fileName = file.name;
      body.fileSize = file.size;
    }
  } else if (typeof options.body === "string" && options.body) {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  if (cleanPath === "/api/auth/login" && method === "POST") {
    const emailInput = String(body.email || "").trim().toLowerCase();
    const pwdInput = String(body.password || "");
    const savedAdminPwd = localStorage.getItem(DEMO_ADMIN_PWD_KEY) || "Sathish";

    if (
      (emailInput === DEMO_ADMIN_EMAIL || emailInput === "admin") &&
      (pwdInput === savedAdminPwd || pwdInput === DEMO_ADMIN_PASSCODE)
    ) {
      return {
        token: `demo:${DEMO_ADMIN_EMAIL}`,
        user: {
          id: "usr_admin_sathish",
          name: "Sathish Kumar P A",
          email: DEMO_ADMIN_EMAIL,
          role: "admin",
          mustChangePassword: false,
        },
      };
    }

    const users = readDemoStore(DEMO_USERS_KEY, []);
    const found = users.find((u) => u.email.toLowerCase() === emailInput && u.password === pwdInput);
    if (!found) {
      throw new Error("Invalid email or password.");
    }
    return {
      token: `demo:${found.email.toLowerCase()}`,
      user: { id: found.id, name: found.name, email: found.email, role: "student", mustChangePassword: false },
    };
  }

  if (cleanPath === "/api/auth/register" && method === "POST") {
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!name || !email || password.length < 6) {
      throw new Error("Name, valid email, and password (6+ chars) are required.");
    }
    if (email === DEMO_ADMIN_EMAIL) {
      throw new Error("This email is reserved.");
    }
    const users = readDemoStore(DEMO_USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error("Account already exists. Please sign in.");
    }
    const newUser = { id: `usr_${Date.now()}`, name, email, password };
    writeDemoStore(DEMO_USERS_KEY, [...users, newUser]);
    return {
      token: `demo:${email}`,
      user: { id: newUser.id, name, email, role: "student", mustChangePassword: false },
    };
  }

  if (cleanPath === "/api/auth/change-password" && method === "POST") {
    if (!currentUser) throw new Error("Not authenticated.");
    const newPassword = String(body.newPassword || "");
    if (currentUser.role === "admin") {
      localStorage.setItem(DEMO_ADMIN_PWD_KEY, newPassword);
    } else {
      const users = readDemoStore(DEMO_USERS_KEY, []).map((u) =>
        u.email.toLowerCase() === currentUser.email.toLowerCase() ? { ...u, password: newPassword } : u,
      );
      writeDemoStore(DEMO_USERS_KEY, users);
    }
    return { user: currentUser };
  }

  if (cleanPath === "/api/auth/me" && method === "GET") {
    if (!currentUser) throw new Error("Not authenticated.");
    return { user: currentUser };
  }

  if (cleanPath === "/api/registrations" && method === "GET") {
    if (currentUser?.role === "admin") return dbService.getRegistrations();
    return currentUser ? dbService.getRegistrationsByEmail(currentUser.email) : [];
  }

  if (cleanPath === "/api/courses" && method === "GET") {
    return dbService.getCourses();
  }
  if (cleanPath === "/api/courses" && method === "POST") {
    return dbService.saveCourse(body);
  }

  if (cleanPath === "/api/updates" && method === "GET") {
    return dbService.getUpdates();
  }
  if (cleanPath === "/api/updates" && method === "POST") {
    return dbService.addUpdate(body);
  }
  if (cleanPath.startsWith("/api/updates/") && method === "DELETE") {
    const id = decodeURIComponent(cleanPath.slice("/api/updates/".length));
    await dbService.deleteUpdate(id);
    return { ok: true };
  }

  if (cleanPath === "/api/enquiries" && method === "GET") {
    return dbService.getEnquiries();
  }
  if (cleanPath.startsWith("/api/enquiries/") && method === "PATCH") {
    const id = decodeURIComponent(cleanPath.slice("/api/enquiries/".length));
    await dbService.updateEnquiryStatus(id, body.status || "resolved");
    return { ok: true };
  }

  if (cleanPath === "/api/mail-logs" && method === "GET") {
    return dbService.getMailLogs();
  }

  if (cleanPath === "/api/materials" && method === "GET") {
    return readDemoStore(DEMO_MATERIALS_KEY, []);
  }
  if (cleanPath === "/api/materials" && method === "POST") {
    const items = readDemoStore(DEMO_MATERIALS_KEY, []);
    const item = {
      id: `mat_${Date.now()}`,
      title: body.title || "Material",
      moduleTag: body.moduleTag || "General",
      description: body.description || "",
      externalUrl: body.externalUrl || "",
      fileName: body.fileName || "",
      fileSize: body.fileSize || 0,
      createdAt: new Date().toISOString(),
    };
    writeDemoStore(DEMO_MATERIALS_KEY, [item, ...items]);
    return item;
  }
  if (cleanPath.startsWith("/api/materials/") && method === "DELETE") {
    const id = decodeURIComponent(cleanPath.slice("/api/materials/".length));
    const items = readDemoStore(DEMO_MATERIALS_KEY, []).filter((m) => m.id !== id);
    writeDemoStore(DEMO_MATERIALS_KEY, items);
    return { ok: true };
  }

  if (cleanPath === "/api/coupons" && method === "GET") {
    return readDemoStore(DEMO_COUPONS_KEY, []);
  }
  if (cleanPath === "/api/coupons" && method === "POST") {
    const items = readDemoStore(DEMO_COUPONS_KEY, []);
    const item = {
      id: `cpn_${Date.now()}`,
      code: String(body.code || "").toUpperCase(),
      courseId: body.courseId || "vibe-coding",
      discountAmount: Number(body.discountAmount) || 0,
      validUntil: body.validUntil || "",
      active: true,
    };
    writeDemoStore(DEMO_COUPONS_KEY, [item, ...items]);
    return item;
  }
  if (cleanPath.startsWith("/api/coupons/") && method === "DELETE") {
    const id = decodeURIComponent(cleanPath.slice("/api/coupons/".length));
    const items = readDemoStore(DEMO_COUPONS_KEY, []).filter((c) => c.id !== id);
    writeDemoStore(DEMO_COUPONS_KEY, items);
    return { ok: true };
  }

  if (cleanPath.startsWith("/api/admin/student-count") && method === "GET") {
    const regs = await dbService.getRegistrations();
    const qs = cleanPath.includes("?") ? cleanPath.split("?")[1] : "";
    const params = new URLSearchParams(qs);
    const from = params.get("from") || "";
    const to = params.get("to") || "";
    const count = regs.filter((r) => {
      if (!from && !to) return true;
      const ts = Date.parse(r.createdAt);
      if (!Number.isFinite(ts)) return false;
      const day = new Date(ts).toISOString().slice(0, 10);
      return (!from || day >= from) && (!to || day <= to);
    }).length;
    return { count };
  }

  throw new Error("Request failed (404)");
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function authFetch(url, options = {}) {
  const { serverOnly = false, ...request } = options;
  const token = getToken();
  if (serverOnly && token.startsWith("demo:") && !url.endsWith("/login")) {
    throw new Error("Sign in with a server account.");
  }
  if (!serverOnly && token.startsWith("demo:")) {
    return handleDemoApi(url, options);
  }
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  try {
    const res = await fetch(url, { ...request, headers });
    const contentType = res.headers.get("content-type") || "";
    const isSpaHtmlFallback = res.ok && !contentType.includes("application/json");
    if ((res.status === 404 || res.status === 405 || isSpaHtmlFallback) && !serverOnly) {
      return handleDemoApi(url, options);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError && !serverOnly) {
      return handleDemoApi(url, options);
    }
    throw err;
  }
}

export const authService = {
  async login(email, password, { serverOnly = false } = {}) {
    const data = await authFetch("./api/auth/login", {
      method: "POST",
      serverOnly,
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    return data.user;
  },

  async register(name, email, password) {
    const data = await authFetch("./api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setToken(data.token);
    return data.user;
  },

  async changePassword(newPassword) {
    const data = await authFetch("./api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ newPassword }),
    });
    return data.user;
  },

  async me({ serverOnly = false } = {}) {
    if (!getToken()) return null;
    try {
      const data = await authFetch("./api/auth/me", { serverOnly });
      return data.user;
    } catch {
      setToken("");
      return null;
    }
  },

  logout() {
    setToken("");
  },

  async getMaterials() {
    return authFetch("./api/materials");
  },

  async uploadMaterial({ title, moduleTag, description, externalUrl, file }) {
    const fd = new FormData();
    fd.append("title", title);
    fd.append("moduleTag", moduleTag || "General");
    fd.append("description", description || "");
    fd.append("externalUrl", externalUrl || "");
    fd.append("courseId", "vibe-coding");
    if (file) fd.append("file", file);
    return authFetch("./api/materials", { method: "POST", body: fd });
  },

  async deleteMaterial(id) {
    return authFetch(`./api/materials/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};
