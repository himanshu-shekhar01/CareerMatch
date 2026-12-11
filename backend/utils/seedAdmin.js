/**
 * Secure Admin Account Seeding Script
 *
 * Admin accounts cannot be created via public registration.
 * Run manually from the backend folder with environment variables:
 *   ADMIN_NAME="Platform Admin" ADMIN_EMAIL="admin@careermatch.local" ADMIN_PASSWORD="StrongPassword123!" node utils/seedAdmin.js
 */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config();

const seedAdmin = async () => {
  const name = (process.env.ADMIN_NAME || 'CareerMatch Admin').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== 'admin') {
        console.error(`Error: A non-admin user already exists with email ${email}.`);
        process.exit(1);
      }
      console.log(`Admin account already exists for ${email}. No changes made.`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
    });

    console.log(`Admin account created successfully: ${admin.email} (id: ${admin._id})`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Failed to seed admin account:', error.message);
    process.exit(1);
  }
};

seedAdmin();
