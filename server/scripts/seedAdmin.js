/**
 * seedAdmin.js — One-time admin bootstrap script.
 *
 * Usage:
 *   npm run seed
 *   # or with custom credentials via env:
 *   SEED_ADMIN_EMAIL=owner@mycafe.vn SEED_ADMIN_PASSWORD=SecurePass123 npm run seed
 *
 * Safety:
 *   - Idempotent: skips if ANY admin already exists — safe to run multiple times
 *   - Blocks default password in production to force setting a real one
 *   - Disconnects cleanly whether success or failure
 *   - NEVER touches the route layer — POST /api/users stays protected at all times
 *
 * Why not expose via HTTP route?
 *   The previous approach of temporarily commenting out verifyToken is dangerous:
 *   if deployed to production before re-enabling auth, anyone can create an
 *   admin account (equivalent to Bug #3 severity). A seed script that runs
 *   directly against the DB via Mongoose has zero HTTP exposure.
 */

'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

// Import after dotenv so env vars are available to the model
const User = require('../models/User');

// ── Configuration — override via env vars for CI/CD or first deploy ──────────
const {
  MONGODB_URI,
  SEED_ADMIN_NAME     = 'Admin',
  SEED_ADMIN_EMAIL    = 'admin@cafe.vn',
  SEED_ADMIN_PASSWORD = 'changeme_immediately',
  SEED_ADMIN_POSITION = 'admin_system',
  NODE_ENV            = 'development',
} = process.env;

// ── Guards ────────────────────────────────────────────────────────────────────
if (!MONGODB_URI) {
  console.error('❌  MONGODB_URI not found in .env — cannot connect to database.');
  process.exit(1);
}

if (NODE_ENV === 'production' && SEED_ADMIN_PASSWORD === 'changeme_immediately') {
  console.error('❌  Default password detected in production environment.');
  console.error('    Set SEED_ADMIN_PASSWORD in your .env (or CI secret) to a strong password.');
  process.exit(1);
}

// ── Seed function ─────────────────────────────────────────────────────────────
async function seedAdmin() {
  console.log('🔌  Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log(`✅  Connected: ${mongoose.connection.host}`);

  // Idempotency: do nothing if any admin already exists
  const existing = await User.findOne({ role: 'admin' });
  if (existing) {
    console.log(`ℹ️   Admin already exists (${existing.email}) — skipping.`);
    return;
  }

  const admin = await User.create({
    name:     SEED_ADMIN_NAME,
    email:    SEED_ADMIN_EMAIL,
    password: SEED_ADMIN_PASSWORD,  // hashed by the pre-save hook in User model
    role:     'admin',
    position: SEED_ADMIN_POSITION,
    isActive: true,
  });

  console.log('');
  console.log('✅  Admin account created successfully:');
  console.log(`    Email   : ${admin.email}`);
  console.log(`    Position: ${admin.position}`);
  if (NODE_ENV !== 'production') {
    console.log(`    Password: ${SEED_ADMIN_PASSWORD}   ← change this immediately after login`);
  }
  console.log('');
  console.log('⚠️   Change the password immediately after first login!');
}

// ── Run ───────────────────────────────────────────────────────────────────────
seedAdmin()
  .then(() => {
    console.log('👋  Done.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
