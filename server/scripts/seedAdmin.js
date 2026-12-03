require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const admin = {
  name: process.env.ADMIN_NAME || "BoomTech Admin",
  email: (process.env.ADMIN_EMAIL || "admin@boomtech.com").toLowerCase(),
  password: process.env.ADMIN_PASSWORD || "BoomTech.1",
};

async function seedAdmin() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set in the server environment.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const passwordHash = await bcrypt.hash(admin.password, 12);

  await User.findOneAndUpdate(
    { email: admin.email },
    {
      name: admin.name,
      email: admin.email,
      role: "admin",
      passwordHash,
    },
    { upsert: true, runValidators: true, returnDocument: "after" },
  );

  console.log(`Admin account ready: ${admin.email}`);
}

seedAdmin()
  .catch((error) => {
    console.error("Unable to seed admin:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
