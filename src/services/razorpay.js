const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID;

export const isRazorpayConfigured = Boolean(RAZORPAY_KEY_ID);

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Initiates Razorpay Standard Web Checkout:
 * 1. Calls POST /api/create-order to create a server-side Razorpay order
 * 2. Opens Razorpay Checkout modal with order_id
 * 3. Sends razorpay_payment_id, razorpay_order_id, razorpay_signature to POST /api/verify-payment
 */
export async function processCoursePayment({ course, student }) {
  if (!isRazorpayConfigured) {
    throw new Error(
      "Razorpay Key ID is not configured. Set VITE_RAZORPAY_KEY_ID in .env.",
    );
  }

  const amountPaise = Math.round(Number(course.price) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new Error("Course amount must be at least ₹1 (100 paise).");
  }

  const loaded = await loadRazorpayScript();
  if (!loaded) {
    throw new Error(
      "Could not load Razorpay Checkout. Please check your internet connection.",
    );
  }

  // Step 1: Create Order on Backend
  const orderRes = await fetch("./api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: `sog_${course.id}_${Date.now()}`.slice(0, 40),
    }),
  });

  const orderData = await orderRes.json().catch(() => ({}));
  if (!orderRes.ok || !orderData.order_id) {
    throw new Error(
      orderData.error || "Could not create Razorpay order on server.",
    );
  }

  // Step 2 & 3: Open Checkout Modal & Verify Signature on Backend
  return new Promise((resolve, reject) => {
    const options = {
      key: RAZORPAY_KEY_ID,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      order_id: orderData.order_id,
      name: "SkillOnGo",
      description: `${course.title} (${course.startDate})`,
      prefill: {
        name: student.name,
        email: student.email,
        contact: student.phone,
      },
      notes: {
        courseId: course.id,
        courseTitle: course.title,
        college: student.college || "N/A",
      },
      theme: {
        color: "#6241e8",
      },
      handler: async function (response) {
        try {
          const verifyRes = await fetch("./api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok || !verifyData.verified) {
            return reject(
              new Error(verifyData.error || "Payment signature verification failed."),
            );
          }

          resolve({
            success: true,
            mode: "razorpay",
            paymentId: response.razorpay_payment_id,
            orderId: response.razorpay_order_id,
            signature: response.razorpay_signature,
            amount: course.price,
            currency: orderData.currency || "INR",
          });
        } catch (err) {
          reject(new Error(err?.message || "Payment verification request failed."));
        }
      },
      modal: {
        ondismiss: function () {
          reject(new Error("Payment cancelled by user."));
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", function (resp) {
      reject(
        new Error(
          resp?.error?.description || "Payment failed. Please try again.",
        ),
      );
    });
    rzp.open();
  });
}
