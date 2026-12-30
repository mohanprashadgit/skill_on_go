import { jsPDF } from "jspdf";
import { CONTACT_EMAIL, LOCATION } from "../data/seedData";

function money(val) {
  return `Rs. ${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Generates and downloads a formatted PDF Tax Invoice / Bill for a paid registration.
 */
export function downloadRegistrationBillPdf(reg) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;

  const invoiceNo =
    reg.invoiceNumber || `INV-SOG-${String(reg.id || Date.now()).slice(-6).toUpperCase()}`;
  const dateStr = new Date(reg.createdAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Top Header Banner
  doc.setFillColor(25, 19, 58);
  doc.rect(0, 0, pageWidth, 108, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text("SkillOnGo", margin, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(218, 212, 248);
  doc.text(`${LOCATION}  |  ${CONTACT_EMAIL}  |  https://skillongo.com`, margin, 68);
  doc.text("Founder: Prof. Sathish Kumar P A", margin, 84);

  doc.setTextColor(198, 255, 133);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("TAX INVOICE / BILL", pageWidth - margin, 50, { align: "right" });
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`Invoice #: ${invoiceNo}`, pageWidth - margin, 68, { align: "right" });
  doc.text(`Date: ${dateStr}`, pageWidth - margin, 84, { align: "right" });

  // Billed To & Payment Details
  let y = 142;
  doc.setTextColor(91, 61, 245);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("BILLED TO", margin, y);
  doc.text("PAYMENT DETAILS", pageWidth / 2 + 16, y);

  y += 18;
  doc.setTextColor(24, 23, 53);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(reg.studentName || "Student", margin, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(reg.email || "", margin, y + 16);
  doc.text(reg.phone || "", margin, y + 32);
  if (reg.college) doc.text(reg.college, margin, y + 48);

  doc.text(`Status: ${reg.paymentStatus || "PAID"}`, pageWidth / 2 + 16, y);
  doc.text(`Payment ID: ${reg.paymentId || "-"}`, pageWidth / 2 + 16, y + 16);
  if (reg.orderId) doc.text(`Order ID: ${reg.orderId}`, pageWidth / 2 + 16, y + 32);
  doc.text(`Registration ID: ${reg.id || "-"}`, pageWidth / 2 + 16, y + 48);

  // Itemized Table Header
  y += 84;
  doc.setFillColor(244, 241, 255);
  doc.rect(margin, y, pageWidth - margin * 2, 28, "F");
  doc.setTextColor(25, 19, 58);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("DESCRIPTION", margin + 12, y + 18);
  doc.text("AMOUNT (INR)", pageWidth - margin - 12, y + 18, { align: "right" });

  const baseAmt = Number(reg.baseAmount) || Number(reg.amount) || 0;
  const discountAmt = Number(reg.discountAmount) || 0;
  const taxableAmt = Math.max(0, baseAmt - discountAmt);
  const gstAmt = Number(reg.gstAmount) || 0;
  const totalAmt = Number(reg.amount) || taxableAmt + gstAmt;

  // Row 1: Course
  y += 48;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(24, 23, 53);
  doc.text(reg.courseTitle || "Vibe Coding — Build & Ship with AI", margin + 12, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(95, 96, 120);
  doc.text("Live Online Cohort (7 Sessions • 10.5 Hours + 10 Bonus Videos)", margin + 12, y + 15);
  doc.setTextColor(24, 23, 53);
  doc.setFontSize(11);
  doc.text(money(baseAmt), pageWidth - margin - 12, y + 4, { align: "right" });

  y += 34;
  doc.setDrawColor(230, 226, 245);
  doc.line(margin, y, pageWidth - margin, y);

  // Summary Rows
  const sumX = pageWidth / 2 + 10;
  y += 24;
  doc.setFontSize(10.5);

  if (discountAmt > 0) {
    doc.setTextColor(8, 124, 104);
    doc.text(
      `Coupon Discount (${reg.couponCode || "PROMO"}):`,
      sumX,
      y,
    );
    doc.text(`- ${money(discountAmt)}`, pageWidth - margin - 12, y, { align: "right" });
    y += 20;

    doc.setTextColor(80, 82, 105);
    doc.text("Taxable Subtotal:", sumX, y);
    doc.text(money(taxableAmt), pageWidth - margin - 12, y, { align: "right" });
    y += 20;
  }

  doc.setTextColor(80, 82, 105);
  doc.text("GST (18%):", sumX, y);
  doc.text(money(gstAmt), pageWidth - margin - 12, y, { align: "right" });

  y += 14;
  doc.setDrawColor(91, 61, 245);
  doc.setLineWidth(1.2);
  doc.line(sumX, y, pageWidth - margin, y);

  y += 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(25, 19, 58);
  doc.text("Total Paid:", sumX, y);
  doc.text(money(totalAmt), pageWidth - margin - 12, y, { align: "right" });

  // Paid Stamp Box
  y += 42;
  doc.setFillColor(230, 249, 243);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 52, 8, 8, "F");
  doc.setTextColor(8, 124, 104);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("PAYMENT RECEIVED — ENROLLMENT CONFIRMED", margin + 16, y + 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    "Sign in at https://skillongo.com (Login Portal) with your registered email to access live class links & materials.",
    margin + 16,
    y + 39,
  );

  // Footer
  doc.setTextColor(130, 132, 152);
  doc.setFontSize(9);
  doc.text(
    "This is a computer-generated bill issued by SkillOnGo. No signature required.",
    pageWidth / 2,
    785,
    { align: "center" },
  );

  doc.save(`SkillOnGo_Bill_${invoiceNo}.pdf`);
}
