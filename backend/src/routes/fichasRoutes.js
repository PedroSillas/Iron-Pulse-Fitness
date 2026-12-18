const express = require('express');
const pool = require('../db');
const { HttpError, asyncHandler, parseId } = require('../utils/errors');

const router = express.Router();

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];
const DIAS_PERMITIDOS = new Set(DIAS_SEMANA);

const BASE_SELECT_FICHA = `
  SELECT
    f.id,
    f.aluno_id,
    a.nome AS aluno_nome,
    a.status_mensalidade,
    f.exercicio_id,
    e.nome AS exercicio_nome,
    e.grupo_muscular,
    e.equipamento,
    f.dia_semana,
    f.series,
    f.repeticoes,
    f.carga_kg,
    f.tempo,
    f.observacoes,
    f.criado_em
  FROM fichas_treino f
  INNER JOIN alunos a ON a.id = f.aluno_id
  INNER JOIN exercicios e ON e.id = f.exercicio_id
`;

function validarPayloadFicha(body) {
  const alunoId = parseId(body.aluno_id, 'ID do aluno');
  const exercicioId = parseId(body.exercicio_id, 'ID do exercício');
  const diaSemana = body.dia_semana ? String(body.dia_semana).trim() : '';
  const series = body.series !== undefined ? Number(body.series) : 3;
  const repeticoes = body.repeticoes ? String(body.repeticoes).trim() : '10-12';
  const cargaKg = body.carga_kg !== undefined && body.carga_kg !== '' ? Number(body.carga_kg) : 0;
  const tempoRaw = body.tempo !== undefined && body.tempo !== null ? String(body.tempo).trim() : '';
  const tempo = tempoRaw || '0';
  const observacoes = body.observacoes ? String(body.observacoes).trim() : null;

  if (!DIAS_PERMITIDOS.has(diaSemana)) {
    throw new HttpError(400, 'Dia da semana inválido.');
  }
  if (!Number.isInteger(series) || series <= 0) {
    throw new HttpError(400, 'Séries deve ser um número inteiro maior que zero.');
  }
  if (Number.isNaN(cargaKg) || cargaKg < 0) {
    throw new HttpError(400, 'Carga (kg) deve ser um número igual ou maior que zero.');
  }
  if (tempo.length > 40) {
    throw new HttpError(400, 'Tempo deve ter no máximo 40 caracteres.');
  }

  return { alunoId, exercicioId, diaSemana, series, repeticoes, cargaKg, tempo, observacoes };
}

async function buscarFichaDetalhadaPorId(id) {
  const { rows } = await pool.query(`${BASE_SELECT_FICHA} WHERE f.id = $1`, [id]);
  return rows[0] || null;
}

// GET /api/fichas - Lista fichas de treino (filtros opcionais: ?aluno_id=1&dia_semana=Segunda-feira)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const condicoes = [];
    const params = [];

    if (req.query.aluno_id) {
      params.push(parseId(req.query.aluno_id, 'ID do aluno'));
      condicoes.push(`f.aluno_id = $${params.length}`);
    }

    if (req.query.dia_semana && DIAS_PERMITIDOS.has(String(req.query.dia_semana))) {
      params.push(String(req.query.dia_semana));
      condicoes.push(`f.dia_semana = $${params.length}`);
    }

    const whereClause = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
    const orderBy = `
      ORDER BY
        CASE f.dia_semana
          WHEN 'Segunda-feira' THEN 1
          WHEN 'Terça-feira' THEN 2
          WHEN 'Quarta-feira' THEN 3
          WHEN 'Quinta-feira' THEN 4
          WHEN 'Sexta-feira' THEN 5
          WHEN 'Sábado' THEN 6
          WHEN 'Domingo' THEN 7
          ELSE 8
        END,
        a.nome ASC,
        f.id ASC
    `;

    const { rows } = await pool.query(`${BASE_SELECT_FICHA} ${whereClause} ${orderBy}`, params);
    res.json(rows);
  })
);

// GET /api/fichas/:id - Busca um item específico da ficha
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID da ficha');
    const ficha = await buscarFichaDetalhadaPorId(id);

    if (!ficha) {
      throw new HttpError(404, 'Item da ficha de treino não encontrado.');
    }
    res.json(ficha);
  })
);

// POST /api/fichas - Vincula um exercício a um aluno em um dia da semana
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { alunoId, exercicioId, diaSemana, series, repeticoes, cargaKg, tempo, observacoes } =
      validarPayloadFicha(req.body);

    const { rows } = await pool.query(
      `INSERT INTO fichas_treino
        (aluno_id, exercicio_id, dia_semana, series, repeticoes, carga_kg, tempo, observacoes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [alunoId, exercicioId, diaSemana, series, repeticoes, cargaKg, tempo, observacoes]
    );

    const fichaCriada = await buscarFichaDetalhadaPorId(rows[0].id);
    res.status(201).json(fichaCriada);
  })
);

// PUT /api/fichas/:id - Atualiza um exercício vinculado na ficha semanal
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID da ficha');
    const { alunoId, exercicioId, diaSemana, series, repeticoes, cargaKg, tempo, observacoes } =
      validarPayloadFicha(req.body);

    const { rows } = await pool.query(
      `UPDATE fichas_treino
       SET aluno_id = $1,
           exercicio_id = $2,
           dia_semana = $3,
           series = $4,
           repeticoes = $5,
           carga_kg = $6,
           tempo = $7,
           observacoes = $8
       WHERE id = $9
       RETURNING id`,
      [alunoId, exercicioId, diaSemana, series, repeticoes, cargaKg, tempo, observacoes, id]
    );

    if (rows.length === 0) {
      throw new HttpError(404, 'Item da ficha de treino não encontrado.');
    }

    const fichaAtualizada = await buscarFichaDetalhadaPorId(rows[0].id);
    res.json(fichaAtualizada);
  })
);

// DELETE /api/fichas/:id - Remove um exercício da ficha do aluno
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'ID da ficha');
    const { rows } = await pool.query('DELETE FROM fichas_treino WHERE id = $1 RETURNING *', [id]);

    if (rows.length === 0) {
      throw new HttpError(404, 'Item da ficha de treino não encontrado.');
    }
    res.json({ mensagem: 'Exercício removido da ficha com sucesso.', ficha: rows[0] });
  })
);

module.exports = router;
