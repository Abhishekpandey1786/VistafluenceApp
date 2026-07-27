const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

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

// Single /login route now handles 3 actions via req.body.action:
// 1) action absent/'login'  -> normal email+password login
// 2) action === 'forgot'    -> generate OTP, email it to user
// 3) action === 'reset'     -> verify OTP, set new password
router.post('/login', async (req, res) => {
  try {
    const { email, password, action, otp, newPassword } = req.body;

    // ---------- ACTION: forgot -> send OTP ----------
    if (action === 'forgot') {
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'No account found with this email' });
      }

      const generatedOTP = crypto.randomInt(100000, 999999).toString();
      user.resetPasswordOTP = generatedOTP;
      user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 min
      await user.save({ validateBeforeSave: false });

      await sendEmail({
        to: user.email,
        subject: 'Password Reset OTP - Vistafluence',
        html: `<p>Hi ${user.name},</p>
               <p>Your OTP to reset your password is:</p>
               <h2>${generatedOTP}</h2>
               <p>This OTP is valid for 10 minutes. If you didn't request this, please ignore this email.</p>`,
      });

      return res.json({ success: true, message: 'OTP sent to your email' });
    }

    // ---------- ACTION: reset -> verify OTP + set new password ----------
    if (action === 'reset') {
      const user = await User.findOne({ email });
      if (!user || !user.resetPasswordOTP || !user.resetPasswordExpire) {
        return res.status(400).json({ success: false, message: 'Invalid request' });
      }

      if (user.resetPasswordOTP !== otp) {
        return res.status(400).json({ success: false, message: 'Invalid OTP' });
      }

      if (user.resetPasswordExpire < Date.now()) {
        return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
      }

      user.password = newPassword; // pre-save hook hashes it
      user.resetPasswordOTP = null;
      user.resetPasswordExpire = null;
      await user.save();

      return res.json({ success: true, message: 'Password reset successful. Please login with your new password.' });
    }

    // ---------- DEFAULT: normal login ----------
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

module.exports = router;