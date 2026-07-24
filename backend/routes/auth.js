const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

// ================= EMAIL TRANSPORTER (same file) =================
// NOTE: service:'gmail' kabhi kabhi IPv6 address (2607:f8b0:...) pe connect
// karne ki koshish karta hai, aur Render/Railway jaise hosts par IPv6 kaam
// nahi karta -> ENETUNREACH error. Isliye explicit host/port + family:4
// (force IPv4) use kar rahe hain.
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // port 465 ke liye true, 587 ke liye false hota
  auth: {
    user: process.env.EMAIL_USER, // .env mein set karein
    pass: process.env.EMAIL_PASS, // Gmail App Password (16-digit), normal password nahi chalega
  },
  family: 4, // force IPv4 - ye line ENETUNREACH error fix karti hai
});

async function sendOtpEmail(toEmail, otp, userName) {
  try {
    await transporter.sendMail({
      from: `"Vistafluence" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: 'Password Reset OTP - Vistafluence',
      html: `
        <div style="font-family: sans-serif; padding: 24px; background: #0A0A0A; color: #FFFFFF; border-radius: 12px;">
          <h2 style="color: #FFFFFF;">Hi ${userName || 'there'},</h2>
          <p style="color: rgba(255,255,255,0.7);">Aapka password reset OTP hai:</p>
          <h1 style="letter-spacing: 6px; color: #E8C87A;">${otp}</h1>
          <p style="color: rgba(255,255,255,0.5); font-size: 13px;">
            Ye OTP 10 minute mein expire ho jayega. Agar aapne ye request nahi ki thi,
            to is email ko ignore karein — aapka account safe hai.
          </p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error('Email send error:', err);
    return false;
  }
}

// ================= REGISTER =================
router.post('/register', async (req, res) => {
  try {
    const { role, email, password, name, niche, platforms, ratePerPromotion,
      companyName, industry, budget } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ success: false, message: 'Email already registered' });

    const userData = { role, email, password, name };
    if (role === 'influencer') {
      Object.assign(userData, { niche, platforms, ratePerPromotion });
    } else if (role === 'brand') {
      Object.assign(userData, { companyName, industry, budget });
    }

    const user = await User.create(userData);
    const token = generateToken(user._id);
    res.status(201).json({ success: true, token, user: sanitize(user) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================= LOGIN =================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (user.isBanned) {
      return res.status(403).json({ success: false, message: `Banned: ${user.banReason}` });
    }
    const token = generateToken(user._id);
    res.json({ success: true, token, user: sanitize(user) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================= FORGOT PASSWORD (same file) =================
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email zaroori hai' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Is email se koi account nahi mila' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetOtp = otp;
    user.resetOtpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    const emailSent = await sendOtpEmail(user.email, otp, user.name);
    if (!emailSent) {
      return res.status(500).json({ success: false, message: 'Email bhejne mein error aayi, dobara try karein' });
    }

    res.json({ success: true, message: 'OTP aapke email par bhej diya gaya hai' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================= RESET PASSWORD =================
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Sabhi fields zaroori hain' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password kam se kam 6 characters ka ho' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !user.resetOtp || !user.resetOtpExpiry) {
      return res.status(400).json({ success: false, message: 'OTP request nahi mili, dobara try karein' });
    }

    if (user.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    }

    if (user.resetOtpExpiry < Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya, naya OTP mangwayein' });
    }

    user.password = newPassword; // pre-save hook automatically hash kar dega
    user.resetOtp = null;
    user.resetOtpExpiry = null;
    await user.save();

    res.json({ success: true, message: 'Password successfully reset ho gaya' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

function sanitize(user) {
  const obj = user.toObject();
  delete obj.password;
  return obj;
}

module.exports = router;