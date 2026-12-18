const { Pool } = require('pg'); //importa a biblioteca pg para poder interagir com o PostgreSQL

const connectionString = process.env.DATABASE_URL; //Pega o valor do DATABASE_URL do arquivo .env para conectar com o banco de dados

if (!connectionString) {
  console.warn(
    'AVISO: Variável DATABASE_URL não definida. Configure backend/.env ou as variáveis de ambiente no Render.'
  );
}

// Neon e provedores em nuvem exigem SSL; em localhost(na máquina mesmo) sem sslmode=require, desativa SSL
const isLocalhost =
  connectionString &&
  (connectionString.includes('localhost') || connectionString.includes('127.0.0.1')) &&
  !connectionString.includes('sslmode=require');

const pool = new Pool({
  connectionString,
  ssl: isLocalhost ? false : { rejectUnauthorized: false },
});

pool.on('error', (err) => {
  console.error('Erro inesperado no pool do PostgreSQL:', err);
});

module.exports = pool;
