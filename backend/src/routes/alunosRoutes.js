const express = require('express');
const pool = require('../db');
const { HttpError, asyncHandler, parseId } = require('../utils/errors');

const router = express.Router();
const STATUS_PERMITIDOS = new Set(['ativa', 'pendente']);

function validarPayloadAluno(body) {
  const nome = body.nome ? String(body.nome).trim() : '';
  const email = body.email ? String(body.email).trim().toLowerCase() : '';
  const telefone = body.telefone ? String(body.telefone).trim() : null;
  const statusMensalidade = body.status_mensalidade
    ? String(body.status_mensalidade).trim().toLowerCase()
    : 'ativa';
  const dataMatricula = body.data_matricula || null;

  if (!nome || !email) {
    throw new HttpError(400, 'Nome e e-mail do aluno são obrigatórios.');
  }
  if (!STATUS_PERMITIDOS.has(statusMensalidade)) {
    throw new HttpError(400, 'Status de mensalidade deve ser "ativa" ou "pendente".');
  }

  return { nome, email, telefone, statusMensalidade, dataMatricula };
}

// GET /api/alunos - Lista todos os alunos (com filtro opcional ?status=ativa|pendente)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status } = req.query;
    const params = [];
    let query = 'SELECT * FROM alunos';

    if (status && STATUS_PERMITIDOS.has(String(status).toLowerCase())) {
      params.push(String(status).toLowerCase());
      query += ' WHERE status_mensalidade = $1';
    }

    query += ' ORDER BY nome ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  })
);

// GET /api/alunos/:id - Busca um aluno específico
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do aluno');
    const { rows } = await pool.query('SELECT * FROM alunos WHERE id = $1', [id]);

    if (rows.length === 0) {
      throw new HttpError(404, 'Aluno não encontrado.');
    }
    res.json(rows[0]);
  })
);

// POST /api/alunos - Cadastra um novo aluno
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { nome, email, telefone, statusMensalidade, dataMatricula } = validarPayloadAluno(req.body);

    const { rows } = await pool.query(
      `INSERT INTO alunos (nome, email, telefone, status_mensalidade, data_matricula)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE))
       RETURNING *`,
      [nome, email, telefone, statusMensalidade, dataMatricula]
    );

    res.status(201).json(rows[0]);
  })
);

// PUT /api/alunos/:id - Atualiza os dados de um aluno
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do aluno');
    const { nome, email, telefone, statusMensalidade, dataMatricula } = validarPayloadAluno(req.body);

    const { rows } = await pool.query(
      `UPDATE alunos
       SET nome = $1,
           email = $2,
           telefone = $3,
           status_mensalidade = $4,
           data_matricula = COALESCE($5::date, data_matricula)
       WHERE id = $6
       RETURNING *`,
      [nome, email, telefone, statusMensalidade, dataMatricula, id]
    );

    if (rows.length === 0) {
      throw new HttpError(404, 'Aluno não encontrado.');
    }
    res.json(rows[0]);
  })
);

// DELETE /api/alunos/:id - Exclui um aluno (e suas fichas em cascata)
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do aluno');
    const { rows } = await pool.query('DELETE FROM alunos WHERE id = $1 RETURNING *', [id]);

    if (rows.length === 0) {
      throw new HttpError(404, 'Aluno não encontrado.');
    }
    res.json({ mensagem: 'Aluno excluído com sucesso.', aluno: rows[0] });
  })
);

module.exports = router;
