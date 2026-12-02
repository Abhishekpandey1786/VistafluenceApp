const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const mongoose = require("mongoose");

const User = require("../models/User");
const Order = require("../models/instamojo");
const { getMaxApplications } = require("../utils/planLimits");

// -------------------------------------
// PLAN PRICES: GST INCLUDED
// -------------------------------------
const PLANS = {
  BASIC: { name: "Basic", amount: 116.82 },
  STANDARD: { name: "Standard", amount: 234.82 },
  ADVANCE: { name: "Advanced", amount: 588.82 },
  PREMIUM: { name: "Premium", amount: 1060.82 },
};

const getPlan = (value) => {
  if (!value) return null;

  const key = String(value).trim().toUpperCase();

  if (PLANS[key]) return { code: key, ...PLANS[key] };

  const found = Object.entries(PLANS).find(
    ([, p]) => p.name.toLowerCase() === String(value).trim().toLowerCase()
  );

  return found ? { code: found[0], ...found[1] } : null;
};

// -------------------------------------
// OAUTH TOKEN
// -------------------------------------
let cachedToken = null;
let tokenExpiry = 0;

async function getInstamojoToken() {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const clientId = process.env.INSTAMOJO_CLIENT_ID;
  const clientSecret = process.env.INSTAMOJO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Instamojo Client ID / Client Secret missing");
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(
    "https://api.instamojo.com/oauth2/token/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    console.error("INSTAMOJO TOKEN ERROR:", data);
    throw new Error(
      data.error_description || data.message || "Could not authenticate with Instamojo"
    );
  }

  cachedToken = data.access_token;

  // Token expiry se 60 seconds pehle refresh
  tokenExpiry = Date.now() + (Number(data.expires_in || 3600) - 60) * 1000;

  return cachedToken;
}

// -------------------------------------
// INSTAMOJO API HELPER
// -------------------------------------
async function instamojoRequest(path, options = {}) {
  const token = await getInstamojoToken();

  const response = await fetch(
    `https://api.instamojo.com${path}`,
    {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("INSTAMOJO API ERROR:", response.status, data);

    const error = new Error(
      data.message || data.error || "Instamojo API request failed"
    );

    error.status = response.status;
    error.details = data;
    throw error;
  }

  return data;
}

// -------------------------------------
// SUBSCRIPTION ACTIVATION
// -------------------------------------
async function activateSubscription(userId, planName) {
  return User.findByIdAndUpdate(
    userId,
    {
      $set: {
        "subscription.plan": planName,
        "subscription.status": "Active",
        "subscription.applicationsUsed": 0,
        "subscription.maxApplications": getMaxApplications(planName),
        "subscription.lastResetDate": new Date(),
        "subscription.startDate": new Date(),
        "subscription.expiryDate": new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ),
      },
    },
    { new: true }
  );
}

// -------------------------------------
// SAVE SUCCESSFUL PAYMENT
// -------------------------------------
async function saveSuccessfulPayment({
  userId,
  plan,
  amount,
  paymentId,
  paymentRequestId,
  email,
  buyerName,
}) {
  const existing = await Order.findOne({
    transactionId: paymentId,
    paymentStatus: "SUCCESS",
  });

  // Webhook aur verify endpoint dono call ho sakte hain.
  // Same payment par subscription dobara activate nahi karna.
  if (existing) {
    return User.findById(userId).select("subscription");
  }

  await Order.findOneAndUpdate(
    { orderId: paymentRequestId },
    {
      $set: {
        userId,
        plan: plan.name,
        amount,
        transactionId: paymentId,
        orderId: paymentRequestId,
        paymentStatus: "SUCCESS",
        userEmail: email || "",
        userName: buyerName || "Customer",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return activateSubscription(userId, plan.name);
}

// -------------------------------------
// CREATE PAYMENT
// POST /api/instamojo/pay
// -------------------------------------
router.post("/pay", async (req, res) => {
  try {
    const { plan, userId, email, userName, phone } = req.body;

    if (!userId || !email || !plan) {
      return res.status(400).json({
        success: false,
        message: "Missing required payment details",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const selectedPlan = getPlan(plan.code || plan.name);

    if (!selectedPlan) {
      return res.status(400).json({
        success: false,
        message: "Invalid subscription plan",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!process.env.FRONTEND_URL || !process.env.BACKEND_URL) {
      return res.status(500).json({
        success: false,
        message: "Frontend or backend URL is missing in server configuration",
      });
    }

    const frontendUrl = process.env.FRONTEND_URL.replace(/\/$/, "");
    const backendUrl = process.env.BACKEND_URL.replace(/\/$/, "");

    const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);

    const paymentData = new URLSearchParams({
      purpose: `${selectedPlan.code}|${userId}`,
      amount: selectedPlan.amount.toFixed(2),
      buyer_name: String(userName || user.name || "Customer"),
      email: String(email).trim().toLowerCase(),
      redirect_url:
        `${frontendUrl}/payment-status?userId=${userId}&plan=${selectedPlan.code}`,
      webhook: `${backendUrl}/api/instamojo/webhook`,
      send_email: "false",
      allow_repeated_payments: "false",
    });

    if (cleanPhone.length === 10) {
      paymentData.append("phone", cleanPhone);
    }

    const result = await instamojoRequest(
      "/v2/payment_requests/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: paymentData,
      }
    );

    const paymentRequest = result.payment_request || result;

    if (!paymentRequest.longurl || !paymentRequest.id) {
      console.error("Unexpected payment response:", result);

      return res.status(502).json({
        success: false,
        message: "Instamojo did not return a payment link",
      });
    }

    // Payment history mein pending entry
    await Order.findOneAndUpdate(
      { orderId: paymentRequest.id },
      {
        $setOnInsert: {
          userId,
          plan: selectedPlan.name,
          amount: selectedPlan.amount,
          orderId: paymentRequest.id,
          paymentStatus: "PENDING",
          userEmail: String(email).trim().toLowerCase(),
          userName: String(userName || user.name || "Customer"),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      url: paymentRequest.longurl,
      paymentRequestId: paymentRequest.id,
    });
  } catch (error) {
    console.error("PAYMENT CREATE ERROR:", error.message);
    console.error("INSTAMOJO DETAILS:", error.details || "");

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Payment link creation failed",
    });
  }
});

// -------------------------------------
// WEBHOOK MAC VERIFICATION
// -------------------------------------
function verifyWebhookMac(body) {
  const data = { ...body };
  const providedMac = String(data.mac || "").toLowerCase();

  delete data.mac;

  const salt = process.env.INSTAMOJO_SALT;

  if (!salt || !providedMac) return false;

  const keys = Object.keys(data).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );

  const payload = keys.map((key) => data[key]).join("|");

  const calculatedMac = crypto
    .createHmac("sha1", salt)
    .update(payload)
    .digest("hex")
    .toLowerCase();

  if (providedMac.length !== calculatedMac.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(providedMac),
    Buffer.from(calculatedMac)
  );
}

// -------------------------------------
// WEBHOOK
// POST /api/instamojo/webhook
// -------------------------------------
router.post("/webhook", async (req, res) => {
  try {
    const data = req.body || {};

    if (!verifyWebhookMac(data)) {
      console.error("Instamojo webhook MAC verification failed");
      return res.status(400).send("Invalid MAC");
    }

    if (data.status !== "Credit") {
      return res.status(200).send("Payment not successful");
    }

    const [planCode, userId] = String(data.purpose || "").split("|");
    const selectedPlan = getPlan(planCode);

    if (
      !selectedPlan ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !data.payment_id ||
      !data.payment_request_id
    ) {
      return res.status(400).send("Invalid payment information");
    }

    const paidAmount = Number(data.amount);

    if (Math.abs(paidAmount - selectedPlan.amount) > 0.01) {
      console.error("Webhook amount mismatch");
      return res.status(400).send("Amount mismatch");
    }

    await saveSuccessfulPayment({
      userId,
      plan: selectedPlan,
      amount: paidAmount,
      paymentId: data.payment_id,
      paymentRequestId: data.payment_request_id,
      email: data.buyer,
      buyerName: data.buyer_name,
    });

    return res.status(200).send("OK");
  } catch (error) {
    console.error("WEBHOOK ERROR:", error);
    return res.status(500).send("Webhook processing failed");
  }
});

// -------------------------------------
// VERIFY PAYMENT
// POST /api/instamojo/verify-status
// -------------------------------------
router.post("/verify-status", async (req, res) => {
  try {
    const {
      payment_id,
      payment_request_id,
      userId,
      planCode,
    } = req.body;

    if (
      !payment_id ||
      !payment_request_id ||
      !userId ||
      !planCode ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing or invalid verification details",
      });
    }

    const selectedPlan = getPlan(planCode);

    if (!selectedPlan) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan",
      });
    }

    // Verify payment directly with Instamojo
    const [paymentResult, requestResult] = await Promise.all([
      instamojoRequest(`/v2/payments/${encodeURIComponent(payment_id)}/`),
      instamojoRequest(
        `/v2/payment_requests/${encodeURIComponent(payment_request_id)}/`
      ),
    ]);

    const payment = paymentResult.payment || paymentResult;
    const paymentRequest =
      requestResult.payment_request || requestResult;

    const expectedPurpose = `${selectedPlan.code}|${userId}`;

    // V2 payment details API returns status=true for successful payments
    const isPaid =
      payment.status === true ||
      payment.status === "true";

    if (!isPaid) {
      return res.status(400).json({
        success: false,
        message: "Payment is not successful",
      });
    }

    // Request purpose must match this user and plan
    if (paymentRequest.purpose !== expectedPurpose) {
      return res.status(400).json({
        success: false,
        message: "Payment request does not match this user or plan",
      });
    }

    const paidAmount = Number(
      payment.amount ?? paymentRequest.amount
    );

    if (
      !Number.isFinite(paidAmount) ||
      Math.abs(paidAmount - selectedPlan.amount) > 0.01
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount mismatch",
      });
    }

    const buyer = await User.findById(userId).lean();

    if (!buyer) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const updatedUser = await saveSuccessfulPayment({
      userId,
      plan: selectedPlan,
      amount: paidAmount,
      paymentId: payment_id,
      paymentRequestId: payment_request_id,
      email: buyer.email,
      buyerName: buyer.name,
    });

    return res.json({
      success: true,
      message: "Subscription activated",
      subscription: updatedUser?.subscription,
    });
  } catch (error) {
    console.error("VERIFY ERROR:", error.message);
    console.error("INSTAMOJO DETAILS:", error.details || "");

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Payment verification failed",
    });
  }
});

// -------------------------------------
// PAYMENT HISTORY
// GET /api/instamojo/my-orders/:userId
// -------------------------------------
router.get("/my-orders/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid User ID",
      });
    }

    const orders = await Order.find({ userId })
      .sort({ createdAt: -1 });

    return res.json(orders);
  } catch (error) {
    console.error("ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch payment history",
    });
  }
});

module.exports = router;