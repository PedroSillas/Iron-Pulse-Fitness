const express = require('express');
const cors = require('cors');
const pool = require('./db');
const alunosRoutes = require('./routes/alunosRoutes');
const exerciciosRoutes = require('./routes/exerciciosRoutes');
const fichasRoutes = require('./routes/fichasRoutes');
const { errorHandler } = require('./utils/errors');

const app = express();

// Configuração de CORS flexível para desenvolvimento local e FrontEnd hospedado (Netlify/Vercel)
const corsOriginEnv = process.env.CORS_ORIGIN || '*';
const corsOptions = {
  origin:
    corsOriginEnv === '*'
      ? '*'
      : corsOriginEnv.split(',').map((origin) => origin.trim()),
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());

// Rota raiz informativa
app.get('/', (_req, res) => {
  res.json({
    sistema: 'IronPulse Fitness API',
    status: 'online',
    rotas: ['/api/health', '/api/login', '/api/alunos', '/api/exercicios', '/api/fichas'],
  });
});

// Verificação de saúde da API e conexão com PostgreSQL (Neon)
app.get('/api/health', async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT NOW() AS servidor_hora');
    res.json({
      status: 'ok',
      banco: 'conectado',
      timestamp: result.rows[0].servidor_hora,
    });
  } catch (err) {
    next(err);
  }
});

// Login simples por senha única
app.post('/api/login', (req, res) => {
  const senhaInformada =
    req.body && req.body.senha !== undefined ? String(req.body.senha) : '';
  const senhaEsperada = process.env.ADMIN_PASSWORD || 'Ma.champion123';

  if (!senhaInformada) {
    return res.status(400).json({ erro: 'Informe a senha de acesso.' });
  }

  if (senhaInformada !== senhaEsperada) {
    return res.status(401).json({ erro: 'Senha incorreta.' });
  }

  return res.json({ autenticado: true });
});

// Rotas principais do MVP
app.use('/api/alunos', alunosRoutes);
app.use('/api/exercicios', exerciciosRoutes);
app.use('/api/fichas', fichasRoutes);

// Rota não encontrada (404)
app.use((_req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

// Tratamento centralizado de erros
app.use(errorHandler);

module.exports = app;
