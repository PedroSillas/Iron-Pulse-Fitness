// =============================================================================
// Configuração da URL base da API (BackEnd) (integra o front-end com o back-end)
// =============================================================================
// Em desenvolvimento local, aponta para http://localhost:3000/api.
// Ao publicar o BackEnd no Render e o FrontEnd no Vercel,
// substitua PRODUCTION_API_URL pela URL pública gerada pelo Render.
// =============================================================================

const LOCAL_API_URL = 'http://localhost:3000/api';
const PRODUCTION_API_URL = 'https://iron-pulse-fitness-api.onrender.com/api';

const isLocalHost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.protocol === 'file:';

window.APP_CONFIG = {
  API_BASE_URL: isLocalHost ? LOCAL_API_URL : PRODUCTION_API_URL,
};
