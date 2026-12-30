import React, { useState } from "react";
import { Mail, MapPin, Send, CheckCircle2, Users, Code2, MessageSquare } from "lucide-react";
import { CONTACT_EMAIL, LOCATION } from "../data/seedData";
import { dbService } from "../services/firebase";
import { sendMail, buildMailtoLink } from "../services/mail";

export default function ContactSection({ onEnquirySaved }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    topic: "Course Enquiry (Vibe Coding)",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in your name, email, and message.");
      return;
    }
    setSubmitting(true);
    try {
      await dbService.createEnquiry(form);
      await sendMail({
        to: form.email,
        toName: form.name,
        subject: `SkillOnGo | We received your enquiry: ${form.topic}`,
        message: `Hi ${form.name},\n\nThank you for reaching out to SkillOnGo regarding "${form.topic}". We have received your message and will get back to you shortly.\n\nYour message:\n${form.message}\n\nBest regards,\nSkillOnGo Team`,
        type: "contact-auto-reply",
      });
      setSent(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        topic: "Course Enquiry (Vibe Coding)",
        message: "",
      });
      if (onEnquirySaved) onEnquirySaved();
    } catch (err) {
      setError(err.message || "Could not submit enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="wrap section" id="contact">
      <div className="contact-loop" aria-hidden="true">
        {[0,1].map((copy) => <div key={copy}>
          {[["Learn together", Users], ["Build real apps", Code2], ["Ship with AI", MessageSquare]].map(([text, Icon]) =>
            <React.Fragment key={text}>{text}<Icon /></React.Fragment>)}
        </div>)}
      </div>
      <div className="contact-grid">
        <div>
          <small>Contact Us</small>
          <h2 style={{ marginTop: 10 }}>Have questions about batches or college workshops?</h2>
          <p>
            Send us a message directly—your enquiry is saved to our database and acknowledged via email.
            You can also reach us anytime at our official email.
          </p>
          <div className="contact-info">
            <div className="item">
              <Mail size={18} />
              <a href={buildMailtoLink("SkillOnGo Enquiry", "Hello SkillOnGo,")}>{CONTACT_EMAIL}</a>
            </div>
            <div className="item">
              <MapPin size={18} />
              <span>{LOCATION}</span>
            </div>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          {sent ? (
            <div className="success-box" role="status">
              <CheckCircle2 size={28} color="#087c68" />
              <div>
                <h4>Message Sent!</h4>
                <p>
                  Thank you for contacting SkillOnGo. We&apos;ve logged your enquiry and sent a
                  confirmation email.
                </p>
                <button
                  type="button"
                  className="secondary"
                  style={{ marginTop: 10 }}
                  onClick={() => setSent(false)}
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="form-row">
                <label>
                  Full Name *
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
                <label>
                  Email Address *
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Phone / WhatsApp
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </label>
                <label>
                  Topic
                  <select
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  >
                    <option>Course Enquiry (Vibe Coding)</option>
                    <option>Other Courses</option>
                    <option>College Workshop</option>
                    <option>Certificate Verification</option>
                    <option>General Support</option>
                  </select>
                </label>
              </div>
              <label>
                Message *
                <textarea
                  rows={4}
                  required
                  placeholder="Tell us what you'd like to learn or ask..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </label>
              {error ? <p className="err-text" role="alert">{error}</p> : null}
              <button type="submit" className="primary" disabled={submitting}>
                <Send size={16} />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
