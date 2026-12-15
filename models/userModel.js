const mongoose = require('mongoose');

const alamatSchema = new mongoose.Schema({
  jalan: { type: String, trim: true, default: '' },
  kota: { type: String, trim: true, default: '' },
  provinsi: { type: String, trim: true, default: '' },
  kodePos: { type: String, trim: true, default: '' },
}, { _id: false });

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'username wajib diisi'],
    unique: true,
    trim: true,
    lowercase: true,
    minlength: [3, 'username minimal 3 karakter'],
  },
  // select: false -> hash password tidak ikut terbaca kecuali diminta eksplisit .select('+password')
  password: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: { values: ['user', 'admin'], message: "role hanya boleh 'user' atau 'admin'" },
    default: 'user',
  },
  nama: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, lowercase: true, default: '' },
  telepon: { type: String, trim: true, default: '' },
  alamat: { type: alamatSchema, default: () => ({}) },
  createdAt: { type: Date, default: Date.now },
}, {
  versionKey: false,
});

module.exports = mongoose.model('User', userSchema);
