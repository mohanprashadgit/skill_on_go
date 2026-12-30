import { dbService } from "./firebase";
import { CONTACT_EMAIL } from "../data/seedData";

export async function sendMail({ to, toName, subject, message, type = "general" }) {
  try {
    const res = await fetch("./api/mail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, toName, subject, message, type }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback to local log
  }
  return dbService.logMail({
    to,
    subject,
    message,
    type,
    provider: "local-log",
    status: "Queued (Offline)",
  });
}

export function buildMailtoLink(subject, body) {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}
