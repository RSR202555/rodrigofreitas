import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initDatabase } from './db/database.js';

import authRoutes from './routes/auth.js';
import checkoutRoutes from './routes/checkout.js';
import webhookRoutes from './routes/webhooks.js';
import studentRoutes from './routes/students.js';
import anamnesisRoutes from './routes/anamnesis.js';
import protocolRoutes from './routes/protocols.js';
import paymentRoutes from './routes/payments.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationRoutes from './routes/notifications.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize DB tables and seed data
initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors({
  origin: true,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    system: 'Alivia Dor - Plataforma de Consultoria Fitness Rodrigo Freitas',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/anamnesis', anamnesisRoutes);
app.use('/api/protocols', protocolRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);

// In production, serve static files from Vite build
const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

// For SPA routing fallback in production
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const indexPath = path.resolve(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  next();
});

app.listen(PORT, () => {
  console.log(`[ALIVIA DOR API] Servidor backend ativo na porta ${PORT}`);
  console.log(`[ALIVIA DOR API] Health check em http://localhost:${PORT}/api/health`);
});
