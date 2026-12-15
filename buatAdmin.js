// Membuat akun admin, atau menaikkan akun yang sudah ada menjadi admin.
// Pakai: npm run buat-admin -- <username> <password>
require('dotenv').config({ quiet: true });
const dns = require('node:dns');
if ((process.env.DB_URI || process.env.MONGODB_URI || '').startsWith('mongodb+srv://')) {
  try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch { /* gunakan DNS sistem */ }
}
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/userModel');

async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password || password.length < 8) {
    throw new Error('Pakai: npm run buat-admin -- <username> <password minimal 8 karakter>');
  }

  const dbUri = process.env.DB_URI || process.env.MONGODB_URI;
  if (!dbUri) {
    throw new Error('DB_URI belum diatur pada file .env');
  }

  await mongoose.connect(dbUri);
  try {
    const hashed = await bcrypt.hash(password, 10);
    const namaUser = username.trim().toLowerCase();
    let user = await User.findOne({ username: namaUser });

    if (user) {
      user.password = hashed;
      user.role = 'admin';
      await user.save();
    } else {
      user = await User.create({
        username: namaUser,
        password: hashed,
        role: 'admin',
        nama: 'Admin Warung Nusantara',
      });
    }

    console.log(`Admin siap: ${user.username} (role: ${user.role})`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
