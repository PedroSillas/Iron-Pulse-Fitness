const express = require('express');
const pool = require('../db');
const { HttpError, asyncHandler, parseId } = require('../utils/errors');

const router = express.Router();

function validarPayloadExercicio(body) {
  const nome = body.nome ? String(body.nome).trim() : '';
  const grupoMuscular = body.grupo_muscular ? String(body.grupo_muscular).trim() : '';
  const equipamento = body.equipamento ? String(body.equipamento).trim() : null;
  const descricao = body.descricao ? String(body.descricao).trim() : null;

  if (!nome || !grupoMuscular) {
    throw new HttpError(400, 'Nome e grupo muscular do exercício são obrigatórios.');
  }

  return { nome, grupoMuscular, equipamento, descricao };
}

// GET /api/exercicios - Lista todos os exercícios
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { grupo_muscular: grupoMuscular } = req.query;
    const params = [];
    let query = 'SELECT * FROM exercicios';

    if (grupoMuscular && String(grupoMuscular).trim() !== '') {
      params.push(String(grupoMuscular).trim());
      query += ' WHERE LOWER(grupo_muscular) = LOWER($1)';
    }

    query += ' ORDER BY grupo_muscular ASC, nome ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  })
);

// GET /api/exercicios/:id - Busca um exercício específico
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do exercício');
    const { rows } = await pool.query('SELECT * FROM exercicios WHERE id = $1', [id]);

    if (rows.length === 0) {
      throw new HttpError(404, 'Exercício não encontrado.');
    }
    res.json(rows[0]);
  })
);

// POST /api/exercicios - Cadastra um novo exercício
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { nome, grupoMuscular, equipamento, descricao } = validarPayloadExercicio(req.body);

    const { rows } = await pool.query(
      `INSERT INTO exercicios (nome, grupo_muscular, equipamento, descricao)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nome, grupoMuscular, equipamento, descricao]
    );

    res.status(201).json(rows[0]);
  })
);

// PUT /api/exercicios/:id - Atualiza um exercício
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do exercício');
    const { nome, grupoMuscular, equipamento, descricao } = validarPayloadExercicio(req.body);

    const { rows } = await pool.query(
      `UPDATE exercicios
       SET nome = $1,
           grupo_muscular = $2,
           equipamento = $3,
           descricao = $4
       WHERE id = $5
       RETURNING *`,
      [nome, grupoMuscular, equipamento, descricao, id]
    );

    if (rows.length === 0) {
      throw new HttpError(404, 'Exercício não encontrado.');
    }
    res.json(rows[0]);
  })
);

// DELETE /api/exercicios/:id - Exclui um exercício
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID do exercício');
    const { rows } = await pool.query('DELETE FROM exercicios WHERE id = $1 RETURNING *', [id]);

    if (rows.length === 0) {
      throw new HttpError(404, 'Exercício não encontrado.');
    }
    res.json({ mensagem: 'Exercício excluído com sucesso.', exercicio: rows[0] });
  })
);

module.exports = router;
