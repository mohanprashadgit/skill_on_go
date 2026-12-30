import React, { useState, useEffect } from "react";
import {
  X,
  CreditCard,
  CheckCircle2,
  Calendar,
  Shield,
  GraduationCap,
  Flame,
  Tag,
  FileDown,
} from "lucide-react";
import { processCoursePayment, isRazorpayConfigured } from "../services/razorpay";
import { dbService } from "../services/firebase";
import { sendMail } from "../services/mail";
import { calculateFeeBreakdown } from "../data/seedData";
import { downloadRegistrationBillPdf } from "../services/invoicePdf";

export default function RegistrationModal({
  open,
  course,
  courses,
  onClose,
  onSuccess,
  onOpenStudentPortal,
}) {
  const [student, setStudent] = useState({
    name: "",
    email: "",
    phone: "",
    college: "",
  });
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    setError("");
    setReceipt(null);
    setCouponErr("");
    setCouponMsg("");
  }, [course, open]);

  if (!open) return null;

  const activeCourse = course || courses?.[0];
  if (!activeCourse) return null;

  const fee = calculateFeeBreakdown(
    activeCourse.price || 4199,
    appliedCoupon?.discountAmount || 0,
  );
  const originalPrice = activeCourse.originalPrice || 7999;

  async function handleApplyCoupon() {
    setCouponErr("");
    setCouponMsg("");
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCheckingCoupon(true);
    try {
      const res = await fetch("./api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, courseId: activeCourse.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponErr(data.error || "Invalid or expired coupon.");
      } else {
        setAppliedCoupon(data);
        setCouponMsg(
          `Coupon ${data.code} applied! ₹${data.discountAmount} off (valid till ${data.validUntil}).`,
        );
      }
    } catch {
      setCouponErr("Could not validate coupon right now.");
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function handlePayAndRegister(e) {
    e.preventDefault();
    setError("");
    if (!student.name.trim() || !student.email.trim() || !student.phone.trim()) {
      setError("Please enter your full name, email, and phone number.");
      return;
    }

    setLoading(true);
    try {
      const payment = await processCoursePayment({
        course: { ...activeCourse, price: fee.total },
        student,
      });

      const reg = await dbService.createRegistration({
        courseId: activeCourse.id,
        courseTitle: activeCourse.title,
        baseAmount: fee.base,
        couponCode: appliedCoupon?.code || "",
        discountAmount: fee.discount,
        gstAmount: fee.gst,
        amount: fee.total,
        paymentId: payment.paymentId,
        orderId: payment.orderId || "",
        paymentMode: payment.mode,
        paymentStatus: "Paid (Incl. 18% GST)",
        studentName: student.name.trim(),
        email: student.email.trim().toLowerCase(),
        phone: student.phone.trim(),
        college: student.college.trim(),
      });

      await sendMail({
        to: student.email.trim(),
        toName: student.name.trim(),
        subject: `SkillOnGo | Bill & Registration Confirmed: ${activeCourse.title}`,
        message: `Hi ${student.name},\n\nYour registration for "${activeCourse.title}" is confirmed!\n\nInvoice #: ${reg.invoiceNumber || reg.id}\nPayment ID: ${payment.paymentId}\nCourse Fee: ₹${fee.base.toFixed(2)}\n${fee.discount > 0 ? `Coupon (${appliedCoupon.code}): -₹${fee.discount.toFixed(2)}\n` : ""}GST (18%): ₹${fee.gst.toFixed(2)}\nTotal Paid: ₹${fee.total.toFixed(2)}\nSchedule: ${activeCourse.schedule}\nStarts: ${activeCourse.startDate}\n\nSign in at https://skillongo.com (Login Portal) using your email (${student.email}) to download your PDF bill, live class link, and course materials.\n\nSee you in class!\nSathish Kumar P A & SkillOnGo Team`,
        type: "registration-confirmation",
      });

      setReceipt({ reg, payment, course: activeCourse, fee });
      if (onSuccess) onSuccess(reg);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="reg-title">
        <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        {receipt ? (
          <div className="receipt-view">
            <div className="receipt-head">
              <CheckCircle2 size={36} color="#087c68" />
              <small>Enrollment &amp; Payment Confirmed</small>
              <h2 id="reg-title">Welcome to {receipt.course.title}!</h2>
            </div>
            <div className="receipt-card">
              <div>
                <span>Invoice Number</span>
                <strong>{receipt.reg.invoiceNumber || receipt.reg.id}</strong>
              </div>
              <div>
                <span>Razorpay Payment ID</span>
                <strong>{receipt.payment.paymentId}</strong>
              </div>
              <div>
                <span>Course Fee</span>
                <strong>₹{receipt.fee.base.toLocaleString("en-IN")}.00</strong>
              </div>
              {receipt.fee.discount > 0 ? (
                <div style={{ color: "#087c68" }}>
                  <span>Coupon ({receipt.reg.couponCode})</span>
                  <strong>- ₹{receipt.fee.discount.toFixed(2)}</strong>
                </div>
              ) : null}
              <div>
                <span>GST (18%)</span>
                <strong>₹{receipt.fee.gst.toFixed(2)}</strong>
              </div>
              <div className="receipt-total">
                <span>Total Paid (INR)</span>
                <strong>₹{receipt.fee.total.toFixed(2)}</strong>
              </div>
              <div>
                <span>Student</span>
                <strong>{receipt.reg.studentName} ({receipt.reg.email})</strong>
              </div>
            </div>
            <div className="actions" style={{ marginTop: 20, flexWrap: "wrap" }}>
              <button
                className="primary"
                onClick={() => downloadRegistrationBillPdf(receipt.reg)}
              >
                <FileDown size={16} /> Download PDF Bill
              </button>
              <button
                className="secondary"
                onClick={() => {
                  const em = receipt.reg.email;
                  onClose();
                  onOpenStudentPortal(em);
                }}
              >
                <GraduationCap size={16} /> Open Login Portal
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePayAndRegister}>
            <small>
              <Flame size={13} /> Limited Time Offer • Live Cohort Registration
            </small>
            <h2 id="reg-title" style={{ marginTop: 6 }}>{activeCourse.title}</h2>
            <p className="muted-sm" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Calendar size={14} /> Starts {activeCourse.startDate} • {activeCourse.schedule}
            </p>

            <div className="coupon-bar">
              <input
                type="text"
                placeholder="Discount coupon (try NEWYEAR27)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  className="secondary btn-sm"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                    setCouponMsg("");
                  }}
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  className="secondary btn-sm"
                  disabled={checkingCoupon}
                  onClick={handleApplyCoupon}
                >
                  <Tag size={14} /> {checkingCoupon ? "..." : "Apply"}
                </button>
              )}
            </div>
            {couponMsg ? <p className="coupon-ok">{couponMsg}</p> : null}
            {couponErr ? <p className="err-text" style={{ margin: "4px 0" }}>{couponErr}</p> : null}

            <div className="gst-breakdown">
              <div className="gst-row">
                <span>
                  Course Fee <em className="badge-offer">Limited Offer</em>
                </span>
                <span>
                  <s className="price-slash-dark">₹{originalPrice.toLocaleString("en-IN")}</s>{" "}
                  <strong>₹{fee.base.toLocaleString("en-IN")}.00</strong>
                </span>
              </div>
              {fee.discount > 0 ? (
                <div className="gst-row" style={{ color: "#087c68", fontWeight: 700 }}>
                  <span>Coupon Discount ({appliedCoupon.code})</span>
                  <span>- ₹{fee.discount.toFixed(2)}</span>
                </div>
              ) : null}
              <div className="gst-row">
                <span>GST (18%)</span>
                <span>₹{fee.gst.toFixed(2)}</span>
              </div>
              <div className="gst-row gst-total">
                <span>Total Payable (incl. GST)</span>
                <strong>₹{fee.total.toFixed(2)}</strong>
              </div>
            </div>

            <div className="form-row">
              <label>
                Full Name *
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Kumar"
                  value={student.name}
                  onChange={(e) => setStudent({ ...student, name: e.target.value })}
                />
              </label>
              <label>
                Email Address *
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={student.email}
                  onChange={(e) => setStudent({ ...student, email: e.target.value })}
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Phone / WhatsApp *
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={student.phone}
                  onChange={(e) => setStudent({ ...student, phone: e.target.value })}
                />
              </label>
              <label>
                College / Organization
                <input
                  type="text"
                  placeholder="Optional"
                  value={student.college}
                  onChange={(e) => setStudent({ ...student, college: e.target.value })}
                />
              </label>
            </div>

            {error ? <p className="err-text">{error}</p> : null}

            <button
              type="submit"
              className="primary"
              style={{ width: "100%", marginTop: 14 }}
              disabled={loading}
            >
              <CreditCard size={18} />
              {loading
                ? "Processing Payment..."
                : `Pay ₹${fee.total.toFixed(2)} (incl. 18% GST)`}
            </button>

            <p className="muted-sm" style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
              <Shield size={14} />
              {isRazorpayConfigured
                ? "Secured by Razorpay Checkout • Instant PDF Bill included."
                : "Configure VITE_RAZORPAY_KEY_ID in .env for Razorpay."}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
