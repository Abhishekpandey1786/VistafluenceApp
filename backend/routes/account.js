const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { notifyRole } = require('../utils/notify');

const GRACE_DAYS = 7;

// User apna account delete request kare
router.post('/delete-request', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be self-deleted this way.' });
    }

    const { reason } = req.body;
    const now = new Date();
    const scheduledDeletionAt = new Date(now.getTime() + GRACE_DAYS * 24 * 60 * 60 * 1000);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        deletionRequested: true,
        deletionRequestedAt: now,
        scheduledDeletionAt,
        deletionReason: reason || '',
      },
      { new: true }
    ).select('-password');

    await notifyRole('admin', {
      type: 'account_deletion_scheduled',
      title: 'Account deletion scheduled',
      body: `${user.email} ne account delete request kiya. Auto-delete on ${scheduledDeletionAt.toDateString()}.`,
      urgent: false,
    });

    res.json({
      success: true,
      message: `Aapka account ${GRACE_DAYS} din baad delete ho jayega. Chahen to isse cancel kar sakte hain.`,
      scheduledDeletionAt,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// User chahe to cancel kar sake (grace period ke andar)
router.post('/delete-cancel', protect, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { deletionRequested: false, deletionRequestedAt: null, scheduledDeletionAt: null, deletionReason: '' },
      { new: true }
    ).select('-password');
    res.json({ success: true, message: 'Deletion request cancel ho gayi.', user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Status check (settings screen me dikhane ke liye)
router.get('/delete-status', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('deletionRequested deletionRequestedAt scheduledDeletionAt');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, ...user.toObject() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;