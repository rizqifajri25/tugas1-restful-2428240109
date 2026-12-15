require('dotenv').config();

const dns = require('node:dns');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/authRoutes');
const menuItemsRoutes = require('./routes/menuItemsRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const logger = require('./middlewares/logger');

const PORT = process.env.PORT || 3000;
const DB_URI = process.env.DB_URI || process.env.MONGODB_URI;

// Hanya terapkan fallback DNS SRV di mesin Windows lokal (bukan di Linux serverless Vercel)
if (!process.env.VERCEL && (DB_URI || '').startsWith('mongodb+srv://')) {
    try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch { /* gunakan DNS sistem */ }
}

let dbPromise = null;
async function ensureDbConnected() {
    if (mongoose.connection.readyState === 1) return mongoose.connection;
    if (!DB_URI) {
        const err = new Error('DB_URI belum diatur pada environment variable');
        err.status = 500;
        throw err;
    }
    if (!dbPromise) {
        dbPromise = mongoose.connect(DB_URI).catch((err) => {
            dbPromise = null;
            throw err;
        });
    }
    return dbPromise;
}

const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

const app = express();

app.use(logger);
app.use(cors({
    origin(origin, callback) {
        // Izinkan request non-browser (curl, Postman, health check) atau jika CORS_ORIGIN tidak disetel
        if (!origin || allowedOrigins.length === 0) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
}));
app.use(express.json());
// Express 5: req.body bernilai undefined bila request tanpa body JSON
app.use((req, res, next) => {
    req.body ??= {};
    next();
});

app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        service: 'Warung Nusantara API (Tugas 3 & 4 PAW II)',
        endpoints: ['/menu-items', '/menu-items/categories', '/auth/register', '/auth/login', '/auth/me'],
    });
});

// Pastikan koneksi MongoDB siap sebelum melayani rute API (penting untuk Vercel Serverless)
app.use(async (req, res, next) => {
    try {
        await ensureDbConnected();
        next();
    } catch (err) {
        next(err);
    }
});

app.use('/auth', authRoutes);
app.use('/menu-items', menuItemsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

// Jalankan server HTTP hanya ketika dieksekusi langsung secara lokal (`node app.js` / `nodemon app.js`)
if (require.main === module) {
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET belum diisi di .env');
        process.exit(1);
    }
    ensureDbConnected()
        .then(() => {
            console.log('Terhubung ke MongoDB');
            app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
        })
        .catch((err) => {
            console.error('Gagal terhubung:', err.message);
            process.exit(1);
        });
}

module.exports = app;
