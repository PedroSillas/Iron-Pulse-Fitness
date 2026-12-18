/**
 * Cria um erro HTTP com statusCode customizado.
 */
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Wrapper para rotas assíncronas encaminharem exceções ao middleware de erro.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Valida e converte um parâmetro de ID inteiro positivo.
 */
function parseId(rawId, label = 'ID') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `${label} inválido.`);
  }
  return id;
}

/**
 * Middleware global de tratamento de erros (incluindo códigos comuns do PostgreSQL).
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ erro: err.message });
  }

  // Códigos padrão do PostgreSQL
  if (err.code === '23505') {
    return res.status(409).json({ erro: 'Registro duplicado. Verifique os dados únicos (ex: e-mail).' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ erro: 'Referência inválida: aluno ou exercício informado não existe.' });
  }
  if (err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({ erro: 'Dados fora do formato ou valores permitidos.' });
  }

  console.error('Erro interno na API:', err);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = {
  HttpError,
  asyncHandler,
  parseId,
  errorHandler,
};
