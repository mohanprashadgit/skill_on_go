import React, { useState } from "react";
import { ShieldCheck, Search, CheckCircle2, AlertCircle } from "lucide-react";
import { dbService } from "../services/firebase";

export default function CertificatesSection() {
  const [certId, setCertId] = useState("");
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleVerify(e) {
    e.preventDefault();
    if (!certId.trim()) return;
    setLoading(true);
    setSearched(false);
    try {
      const found = await dbService.verifyCertificate(certId);
      setResult(found);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="certificates" className="wrap section duo">
      <div>
        <small>Certificates</small>
        <h2>Instant Certificate Verification</h2>
        <p>
          A SkillOnGo certificate of completion records the course and project you finished. It is a
          private training certificate issued by SkillOnGo and carries no government accreditation.
        </p>

        <form className="verify-box" onSubmit={handleVerify}>
          <input
            type="text"
            placeholder="Enter Certificate ID (try SOG-2026-VC01)"
            value={certId}
            onChange={(e) => setCertId(e.target.value)}
          />
          <button type="submit" className="primary" disabled={loading}>
            <Search size={16} />
            {loading ? "Checking..." : "Verify"}
          </button>
        </form>

        {searched && result ? (
          <div className="verify-result valid">
            <CheckCircle2 size={20} />
            <div>
              <strong>Verified Certificate ({result.id})</strong>
              <p>
                Issued to <b>{result.studentName}</b> for <b>{result.courseTitle}</b> on{" "}
                {result.issuedDate}.
              </p>
            </div>
          </div>
        ) : null}

        {searched && !result ? (
          <div className="verify-result invalid">
            <AlertCircle size={20} />
            <div>
              <strong>Certificate Not Found</strong>
              <p>No record matched &ldquo;{certId}&rdquo;. Double-check the ID or contact us.</p>
            </div>
          </div>
        ) : null}
      </div>

      <div id="faq">
        <h2>FAQs</h2>
        {[
          [
            "Who is Vibe Coding for?",
            "Anyone! Beginners, students, and builders who want to ship real web apps using AI coding workflows. Live sessions start 17 Jan (Sat 6–7:30 PM & Sun 2–3:30 PM Online).",
          ],
          [
            "How do I register and pay?",
            "Click Register & Pay on any course, fill in your details, and complete payment via Razorpay (UPI, cards, netbanking). You'll get an instant receipt and Student Portal access.",
          ],
          [
            "Can our college department request a workshop?",
            "Yes. Use the Contact Us form or College Workshop section with your department, student count, and preferred topic.",
          ],
          [
            "How can an employer verify a certificate?",
            "Enter the Certificate ID in the verification box on this page to see the student name, course title, and issue date.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
