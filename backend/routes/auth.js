const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken'); 
const User = require('../models/User');
const crypto = require('crypto');
const { protect } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

function sanitize(user) {
  const obj = user.toObject();
  delete obj.password;
  delete obj.resetOtp;
  delete obj.resetOtpExpiry;
  delete obj.otpVerified;
  return obj;
}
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
router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

function sanitize(user) {
  const obj = user.toObject();
  delete obj.password;
  return obj;
}

// 1. FORGOT PASSWORD - generate & send OTP
// 1. FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    const otp = generateOtp();
    user.resetOtp = otp;
    user.resetOtpExpiry = Date.now() + 10 * 60 * 1000;
    user.otpVerified = false;
    await user.save();

    await sendEmail(
      user.email,
      'Password Reset OTP - Vistafluence',
      `Your OTP for password reset is: ${otp}\nThis code expires in 10 minutes.\nIf you did not request this, please ignore this email.`
    );

    res.status(200).json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    console.error('Forgot Password Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. VERIFY OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user || !user.resetOtp) {
      return res.status(400).json({ success: false, message: 'Invalid request, please request a new OTP' });
    }
    if (user.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: 'Incorrect OTP' });
    }
    if (Date.now() > user.resetOtpExpiry) {
      return res.status(400).json({ success: false, message: 'OTP expired, please request again' });
    }

    user.otpVerified = true;
    await user.save();

    res.status(200).json({ success: true, message: 'OTP verified' });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. RESET PASSWORD
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user || !user.otpVerified || user.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: 'OTP verification required' });
    }
    if (Date.now() > user.resetOtpExpiry) {
      return res.status(400).json({ success: false, message: 'OTP expired, please request again' });
    }

    user.password = newPassword; // pre-save hook hash karega
    user.resetOtp = null;
    user.resetOtpExpiry = null;
    user.otpVerified = false;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successful' });
  } catch (err) {
    console.error('Reset Password Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});
 
module.exports = router;
