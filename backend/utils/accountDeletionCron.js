const cron = require('node-cron');
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const Application = require('../models/Application');

async function deleteOverdueAccounts() {
  const now = new Date();

  const dueUsers = await User.find({
    deletionRequested: true,
    scheduledDeletionAt: { $lt: now },
  }).select('_id role email');

  if (dueUsers.length === 0) return 0;

  for (const user of dueUsers) {
    if (user.role === 'brand') {
      await Campaign.deleteMany({ brand: user._id });
    }
    if (user.role === 'influencer') {
      await Application.deleteMany({ influencer: user._id });
    }
    await User.findByIdAndDelete(user._id);
  }

  console.log(`🗑️  Account deletion cron: permanently deleted ${dueUsers.length} account(s)`);
  return dueUsers.length;
}

function startAccountDeletionCron() {
  cron.schedule('10 0 * * *', () => {
    deleteOverdueAccounts().catch((err) => {
      console.error('❌ Account deletion cron failed:', err);
    });
  });

  console.log('✅ Account deletion cron scheduled (daily at 00:10)');

  deleteOverdueAccounts().catch((err) => {
    console.error('❌ Initial account deletion check failed:', err);
  });
}

module.exports = { deleteOverdueAccounts, startAccountDeletionCron };