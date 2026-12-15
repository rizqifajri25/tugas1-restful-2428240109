const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { errorHttp } = require('../middlewares/errorHandler');

const SALT_ROUNDS = 10;
const PASSWORD_MIN = 8;
const PASSWORD_MAKS_BYTE = 72; // batas bcrypt: karakter setelah byte ke-72 diabaikan

exports.register = async (req, res) => {
  const { username, password, nama, email, telepon, alamat } = req.body;

  if (typeof username !== 'string' || username.trim().length < 3) {
    throw errorHttp(400, 'username wajib diisi, minimal 3 karakter');
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username.trim())) {
    throw errorHttp(400, 'username hanya boleh berisi huruf, angka, titik, strip, atau underscore');
  }
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    throw errorHttp(400, `password wajib diisi, minimal ${PASSWORD_MIN} karakter`);
  }
  if (Buffer.byteLength(password) > PASSWORD_MAKS_BYTE) {
    throw errorHttp(400, `password maksimal ${PASSWORD_MAKS_BYTE} byte`);
  }

  const normalizedAlamat = alamat && typeof alamat === 'object' && !Array.isArray(alamat)
    ? {
        jalan: typeof alamat.jalan === 'string' ? alamat.jalan.trim() : '',
        kota: typeof alamat.kota === 'string' ? alamat.kota.trim() : '',
        provinsi: typeof alamat.provinsi === 'string' ? alamat.provinsi.trim() : '',
        kodePos: typeof alamat.kodePos === 'string' ? alamat.kodePos.trim() : '',
      }
    : {};

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  // Register publik selalu menghasilkan role 'user' (pencegahan privilege escalation)
  const user = await User.create({
    username: username.trim().toLowerCase(),
    password: hashed,
    role: 'user',
    nama: typeof nama === 'string' ? nama.trim() : '',
    email: typeof email === 'string' ? email.trim().toLowerCase() : '',
    telepon: typeof telepon === 'string' ? telepon.trim() : '',
    alamat: normalizedAlamat,
  });

  res.status(201).json({
    id: user._id,
    username: user.username,
    nama: user.nama,
    email: user.email,
    telepon: user.telepon,
    alamat: user.alamat,
    role: user.role,
    createdAt: user.createdAt,
  });
};

exports.login = async (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== 'string' || typeof password !== 'string') {
    throw errorHttp(400, 'username dan password wajib diisi');
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() }).select('+password');
  const cocok = user ? await bcrypt.compare(password, user.password) : false;
  if (!cocok) {
    throw errorHttp(401, 'Username atau password salah');
  }

  const token = jwt.sign(
    { id: user._id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );

  res.json({
    token,
    user: {
      id: user._id,
      username: user.username,
      nama: user.nama,
      role: user.role,
    },
  });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role,
    nama: user?.nama || '',
    email: user?.email || '',
    alamat: user?.alamat || null,
    berlakuSampai: new Date(req.user.exp * 1000),
  });
};
