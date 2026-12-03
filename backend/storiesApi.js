/* storiesApi.js – NoteWave Stories – API (Express + PostgreSQL)  — PROPOSTA
   NoteMoment são postagens prontas (modelos fixos) que ficam visíveis por exatamente 24 horas.
   Uso no server.js (ao lado da linha do journalApi):
     app.use('/api/stories', require('./storiesApi')(db));
*/
const express = require('express');
const jwt = require('jsonwebtoken');

// Mesmo segredo que o journalApi.js e o login usam
const SEGREDO = process.env.JWT_SECRET;

const MAX_STORIES_POR_DIA = 50;
const MEDALHAS = ['medalha_clave_sol', 'medalha_clave_fa', 'medalha_recife'];
const CLAVES = ['sol', 'fa'];

function usuarioDaRequisicao(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  try {
    const p = jwt.verify(h.slice(7), SEGREDO);
    return Number(p.id_usuario ?? p.id) || null;
  } catch (e) { return null; }
}

// Só aceita os campos conhecidos de cada modelo; nunca grava o corpo recebido como veio
const DESAFIOS = [
    'partidas-facil', 'moedas-facil', 'acertos-facil',
    'acertos-medio', 'pontos-medio', 'sequencia-medio', 'estrelas-medio',
    'estrelas-dificil', 'semErros-dificil', 'sequencia-dificil', 'partidas-dificil'
  ];
  
  // Só aceita os campos conhecidos de cada modelo; nunca grava o corpo recebido como veio
  function montarDados(modelo, d) {
    d = d && typeof d === 'object' ? d : {};
    if (modelo === 'medalha') {
      return MEDALHAS.includes(d.chave) ? { chave: d.chave } : null;
    }
    if (modelo === 'sequencia') {
      const dias = Number(d.dias);
      return Number.isInteger(dias) && dias >= 1 && dias <= 3650 ? { dias } : null;
    }
    if (modelo === 'licao') {
      const id = Number(d.id);
      return CLAVES.includes(d.clave) && Number.isInteger(id) && id >= 1 && id <= 1000 ? { clave: d.clave, id } : null;
    }
    if (modelo === 'progresso') {
      const pct = Number(d.pct);
      return Number.isInteger(pct) && pct >= 0 && pct <= 100 ? { pct } : null;
    }
    if (modelo === 'missao') {
      const id = String(d.id || '');
      return DESAFIOS.includes(id) ? { id } : null;
    }
    if (modelo === 'marco') {
      const n = Number(d.n);
      return Number.isInteger(n) && n >= 1 && n <= 1000 ? { n } : null;
    }
    return null;
  }

// `db` deve ser um pg.Pool
module.exports = function (db) {
  const router = express.Router();
  const seguro = fn => (req, res) => fn(req, res).catch(e => {
    console.error('ERRO NOS NOTEMOMENT', e);
    res.status(500).json({ erro: 'Erro no servidor. Tente de novo.' });
  });
  const exigir = (req, res) => {
    const id = usuarioDaRequisicao(req);
    if (!id) res.status(401).json({ erro: 'Entre na sua conta para fazer isso.' });
    return id;
  };
  // Nunca guardar em cache: um story vencido não pode continuar aparecendo
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  // Segundos que faltam para completar 24h, contados pelo relógio do banco
  const SEGUNDOS = `GREATEST(0, CEIL(EXTRACT(EPOCH FROM (s.criado_em + INTERVAL '24 hours' - now())))::int)`;

  // ---------- POSTAR ----------
  router.post('/', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const { modelo, dados } = req.body || {};
    const limpos = montarDados(modelo, dados);
    if (!limpos) return res.status(400).json({ erro: 'NoteMoment inválido.' });

    const { rows: [c] } = await db.query(
      `SELECT COUNT(*)::int AS total FROM stories
       WHERE id_usuario = $1 AND criado_em > now() - INTERVAL '24 hours'`, [eu]);
    if (c.total >= MAX_STORIES_POR_DIA)
      return res.status(429).json({ erro: 'Você já postou o máximo de NoteMoment por hoje. Tente de novo mais tarde.' });

    const { rows: [s] } = await db.query(
      `INSERT INTO stories (id_usuario, modelo, dados) VALUES ($1, $2, $3)
       RETURNING id_story AS id, modelo, dados, criado_em AS "criadoEm"`,
      [eu, modelo, JSON.stringify(limpos)]);
    res.status(201).json(s);
  }));

  // ---------- MEUS STORIES ATIVOS (usado pelo anel do perfil) ----------
  router.get('/meus', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const { rows } = await db.query(
      `SELECT s.id_story AS id, s.modelo, s.dados, s.criado_em AS "criadoEm", ${SEGUNDOS} AS "segundosRestantes"
       FROM stories s
       WHERE s.id_usuario = $1 AND s.criado_em > now() - INTERVAL '24 hours'
       ORDER BY s.criado_em`, [eu]);
    res.json(rows);
  }));

    // ---------- STORIES ATIVOS: os meus + de quem eu sigo ----------
    router.get('/ativos', seguro(async (req, res) => {
        const eu = exigir(req, res); if (!eu) return;
        const { rows } = await db.query(
          `SELECT s.id_story AS id, s.modelo, s.dados, s.criado_em AS "criadoEm", ${SEGUNDOS} AS "segundosRestantes",
                  u.id_usuario AS "idUsuario", u.nome AS autor, u.foto AS "autorFoto",
                  (s.id_usuario = $1) AS meu
           FROM stories s JOIN usuarios u ON u.id_usuario = s.id_usuario
           WHERE s.criado_em > now() - INTERVAL '24 hours'
             AND (
               s.id_usuario = $1
               OR s.id_usuario IN (
                 SELECT id_seguido FROM seguidores WHERE id_seguidor = $1
               )
             )
           ORDER BY s.criado_em DESC LIMIT 100`, [eu]);
        res.json(rows);
      }));

    // ---------- APAGAR MEU STORY ----------
    router.delete('/:id', seguro(async (req, res) => {
        const eu = exigir(req, res); if (!eu) return;
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) return res.status(400).json({ erro: 'NoteMoment inválido.' });
        const { rowCount } = await db.query(
          `DELETE FROM stories WHERE id_story = $1 AND id_usuario = $2`, [id, eu]);
        if (!rowCount) return res.status(404).json({ erro: 'NoteMoment não encontrado.' });
        res.json({ ok: true });
      }));

  return router;
};