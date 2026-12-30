import { defineConfig } from "vite";
import crypto from "node:crypto";
import dotenv from "dotenv";
import Razorpay from "razorpay";

dotenv.config();

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

function razorpayApiPlugin() {
  return {
    name: "razorpay-api-dev-middleware",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === "/api/create-order" && req.method === "POST") {
          const keyId = process.env.RAZORPAY_KEY_ID;
          const keySecret = process.env.RAZORPAY_KEY_SECRET;
          if (!keyId || !keySecret) {
            return sendJson(res, 401, { error: "Razorpay credentials not configured." });
          }

          try {
            const body = await readJsonBody(req);
            const amount = Number(body.amount);
            const currency = body.currency || "INR";
            const receipt = body.receipt || `rcpt_${Date.now()}`;

            if (!Number.isFinite(amount) || amount < 100) {
              return sendJson(res, 400, {
                error: "Amount must be at least 100 paise (₹1).",
              });
            }

            const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
            const order = await razorpay.orders.create({
              amount: Math.round(amount),
              currency,
              receipt,
            });

            return sendJson(res, 200, {
              order_id: order.id,
              amount: order.amount,
              currency: order.currency,
            });
          } catch (err) {
            const status = err?.statusCode === 401 ? 401 : 500;
            return sendJson(res, status, {
              error: err?.error?.description || err?.message || "Failed to create order.",
            });
          }
        }

        if (req.url === "/api/verify-payment" && req.method === "POST") {
          const keySecret = process.env.RAZORPAY_KEY_SECRET;
          if (!keySecret) {
            return sendJson(res, 401, { error: "Razorpay secret not configured." });
          }

          try {
            const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
              await readJsonBody(req);

            if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
              return sendJson(res, 400, { error: "Missing required payment verification fields." });
            }

            const expected = crypto
              .createHmac("sha256", keySecret)
              .update(`${razorpay_order_id}|${razorpay_payment_id}`)
              .digest("hex");

            const sigBuf = Buffer.from(String(razorpay_signature), "utf8");
            const expBuf = Buffer.from(expected, "utf8");
            const valid =
              sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

            if (!valid) {
              return sendJson(res, 400, { verified: false, error: "Invalid payment signature." });
            }

            return sendJson(res, 200, {
              verified: true,
              order_id: razorpay_order_id,
              payment_id: razorpay_payment_id,
            });
          } catch (err) {
            return sendJson(res, 400, {
              verified: false,
              error: err?.message || "Invalid request payload.",
            });
          }
        }

        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [razorpayApiPlugin()],
});
