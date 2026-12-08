import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import supabase from './db/supabaseClient.js';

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

const app = express();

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
    database: supabase ? 'supabase' : 'unconfigured',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Ensure Supabase is configured for all other /api routes
app.use('/api', (req, res, next) => {
  if (!supabase) {
    return res.status(500).json({
      error: 'Supabase não configurado no servidor. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente da Vercel.',
    });
  }
  next();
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

// Always return JSON 404 for unknown /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Rota de API não encontrada: ${req.method} ${req.originalUrl}` });
});

export default app;

