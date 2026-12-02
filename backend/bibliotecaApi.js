/* bibliotecaApi.js – NoteWave Biblioteca Musical – API (Express + PostgreSQL)
   Mesmo padrão do journalApi.js: recebe o pg.Pool, usa o JWT do login atual e consultas parametrizadas.

   Uso no server.js (ANTES da linha  app.use('/api', require('./doacaoApi')(db, transporter));):
     app.use('/api/biblioteca', require('./bibliotecaApi')(db));

   Rotas:
     GET  /api/biblioteca/filtros                    listas para os filtros (instrumentos, estilos, compositores, fontes)
     GET  /api/biblioteca/materiais                  catálogo: busca, filtros e paginação
     GET  /api/biblioteca/materiais/:id              uma peça
     PUT  /api/biblioteca/materiais/:id/favorito     liga/desliga favorito          (login)
     POST /api/biblioteca/materiais/:id/acesso       registra no histórico          (login)
     PUT  /api/biblioteca/materiais/:id/estudado     liga/desliga "estudado"        (login)
     GET  /api/biblioteca/favoritos                  favoritos do usuário           (login)
     GET  /api/biblioteca/historico                  histórico do usuário           (login)
     GET  /api/biblioteca/compositores/:nome         dados do compositor (Open Opus, com cache)

   Importante: o Open Opus entrega só informações sobre compositores. Ele nunca é tratado como partitura.
*/
const express = require('express');
const jwt = require('jsonwebtoken');

const SEGREDO = process.env.JWT_SECRET; // o server.js já exige que exista
const OPENOPUS = 'https://api.openopus.org';
const CACHE_DIAS = 30;

const FONTES = ['mutopia', 'openscore', 'notewave'];
const TIPOS = ['partitura', 'teoria', 'didatico', 'referencia'];
const DIFICULDADES = ['iniciante', 'intermediario', 'avancado'];
const ORDENS = {
  recentes: 'm.criado_em DESC, m.id_material DESC',
  titulo: 'm.titulo ASC, m.id_material ASC',
  compositor: 'm.compositor ASC NULLS LAST, m.titulo ASC'
};

// Só libera abrir/baixar quando a licença registrada é livre (domínio público, CC0 ou Creative Commons).
// Se a licença não for reconhecida, o site mostra apenas as informações e o link da fonte original.
const LICENCA_LIVRE = /(public\s*domain|dom[ií]nio\s*p[uú]blico|cc0|creative\s*commons|\bcc[\s-]*by)/i;
const licencaLivre = l => LICENCA_LIVRE.test(String(l || ''));

const EPOCAS = {
  'Medieval': 'Medieval', 'Renaissance': 'Renascimento', 'Baroque': 'Barroco', 'Classical': 'Clássico',
  'Early Romantic': 'Romantismo inicial', 'Romantic': 'Romântico', 'Late Romantic': 'Romantismo tardio',
  '20th Century': 'Século XX', 'Post-War': 'Pós-guerra', '21st Century': 'Século XXI'
};

// Quem digita em português encontra os dados em inglês (instrumento e estilo vêm do Mutopia).
const SINONIMOS = {
  violino: 'violin', violoncelo: 'cello', violao: 'guitar', guitarra: 'guitar', flauta: 'flute', voz: 'voice',
  orgao: 'organ', cravo: 'harpsichord', trompete: 'trumpet', clarinete: 'clarinet', fagote: 'bassoon',
  trompa: 'horn', harpa: 'harp', alaude: 'lute', bandolim: 'mandolin', acordeao: 'accordion', saxofone: 'saxophone',
  coro: 'choir', orquestra: 'orchestra', percussao: 'percussion', teclado: 'keyboard', contrabaixo: 'bass',
  barroco: 'baroque', classico: 'classical', romantico: 'romantic', renascimento: 'renaissance',
  renascentista: 'renaissance', moderno: 'modern', folclorico: 'folk', hino: 'hymn'
};
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const pedaco = v => '%' + String(v).replace(/[%_\\]/g, '\\$&') + '%';

function usuarioDaRequisicao(req) {
  const h = req.headers.authorization || '';
  if (!SEGREDO || !h.startsWith('Bearer ')) return null;
  try {
    const p = jwt.verify(h.slice(7), SEGREDO);
    return Number(p.id_usuario ?? p.id) || null;
  } catch (e) { return null; }
}

const COLUNAS = `m.id_material, m.fonte, m.tipo, m.titulo, m.compositor, m.instrumento, m.estilo,
  m.dificuldade, m.descricao, m.licenca, m.atribuicao, m.url_fonte, m.url_pdf, m.url_midi, m.url_musicxml, m.url_previa, m.criado_em`;

// n = texto do parâmetro do usuário (ex.: '$5')
const FLAGS = n => `
  EXISTS(SELECT 1 FROM biblioteca_favoritos f WHERE f.id_material = m.id_material AND f.id_usuario = ${n}) AS favorito,
  COALESCE((SELECT h.estudado FROM biblioteca_historico h WHERE h.id_material = m.id_material AND h.id_usuario = ${n}), false) AS estudado`;

function formatar(r) {
  const o = {
    id: r.id_material, fonte: r.fonte, tipo: r.tipo, titulo: r.titulo,
    compositor: r.compositor || null, instrumento: r.instrumento || null, estilo: r.estilo || null,
    dificuldade: r.dificuldade || null, descricao: r.descricao || null,
    licenca: r.licenca, atribuicao: r.atribuicao || null, podeBaixar: licencaLivre(r.licenca),
    urlFonte: r.url_fonte, urlPdf: r.url_pdf || null, urlMidi: r.url_midi || null, urlMusicxml: r.url_musicxml || null, urlPrevia: r.url_previa || null,
    criadoEm: r.criado_em, favorito: !!r.favorito, estudado: !!r.estudado
  };
  if (r.salvoEm) o.salvoEm = r.salvoEm;
  if (r.ultimoAcesso) { o.ultimoAcesso = r.ultimoAcesso; o.acessos = r.acessos; }
  return o;
}

// modo: 'catalogo' | 'favoritos' | 'historico'
async function consultar(db, eu, q, modo) {
  const args = [];
  const arg = v => { args.push(v); return '$' + args.length; };
  const onde = ['m.ativo = true'];
  let join = '', extra = '', ordem = ORDENS[q.ordem] || ORDENS.recentes;

  if (modo === 'favoritos') {
    join = ' JOIN biblioteca_favoritos fx ON fx.id_material = m.id_material AND fx.id_usuario = ' + arg(eu);
    extra = ', fx.criado_em AS "salvoEm"';
    ordem = 'fx.criado_em DESC';
  } else if (modo === 'historico') {
    join = ' JOIN biblioteca_historico hx ON hx.id_material = m.id_material AND hx.id_usuario = ' + arg(eu);
    extra = ', hx.ultimo_acesso AS "ultimoAcesso", hx.acessos';
    ordem = 'hx.ultimo_acesso DESC';
    if (q.estudado === '1') onde.push('hx.estudado = true');
  }

  String(q.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 6).forEach(p => {
    const a = arg(pedaco(p)), sin = SINONIMOS[norm(p)];
    const b = sin ? arg(pedaco(sin)) : null;
    onde.push(`(m.titulo ILIKE ${a} OR m.compositor ILIKE ${a} OR m.instrumento ILIKE ${a} OR m.estilo ILIKE ${a}` +
      (b ? ` OR m.instrumento ILIKE ${b} OR m.estilo ILIKE ${b}` : '') + ')');
  });
  if (q.compositor) onde.push('LOWER(m.compositor) = LOWER(' + arg(texto(q.compositor, 120)) + ')');
  if (q.instrumento) onde.push('m.instrumento ILIKE ' + arg(pedaco(texto(q.instrumento, 80))));
  if (q.estilo) onde.push('LOWER(m.estilo) = LOWER(' + arg(texto(q.estilo, 80)) + ')');
  if (DIFICULDADES.includes(q.dificuldade)) onde.push('m.dificuldade = ' + arg(q.dificuldade));
  if (FONTES.includes(q.fonte)) onde.push('m.fonte = ' + arg(q.fonte));
  if (TIPOS.includes(q.tipo)) onde.push('m.tipo = ' + arg(q.tipo));
  if (q.formato === 'pdf') onde.push("COALESCE(m.url_pdf, '') <> ''");
  if (q.formato === 'midi') onde.push("COALESCE(m.url_midi, '') <> ''");
  if (q.formato === 'musicxml') onde.push("COALESCE(m.url_musicxml, '') <> ''");

  const base = ' FROM biblioteca_materiais m' + join + ' WHERE ' + onde.join(' AND ');
  const total = (await db.query('SELECT COUNT(*)::int AS n' + base, args)).rows[0].n;

  const limite = Math.min(Math.max(parseInt(q.limite, 10) || 24, 1), 48);
  const pagina = Math.max(parseInt(q.pagina, 10) || 1, 1);
  const iEu = arg(eu || 0), iLim = arg(limite), iOff = arg((pagina - 1) * limite);
  const { rows } = await db.query(
    `SELECT ${COLUNAS}${extra}, ${FLAGS(iEu)}${base} ORDER BY ${ordem} LIMIT ${iLim} OFFSET ${iOff}`, args);

  return { itens: rows.map(formatar), total, pagina, limite, temMais: pagina * limite < total };
}

async function abrirJson(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('Open Opus respondeu ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// `db` deve ser um pg.Pool
module.exports = function (db) {
  const router = express.Router();
  const seguro = fn => (req, res) => fn(req, res).catch(e => {
    console.error('ERRO NA BIBLIOTECA:', e);
    res.status(500).json({ erro: 'Erro no servidor. Tente de novo.' });
  });
  const exigir = (req, res) => {
    const id = usuarioDaRequisicao(req);
    if (!id) res.status(401).json({ erro: 'Entre na sua conta para fazer isso.' });
    return id;
  };
  const idDaUrl = req => {
    const n = Number(req.params.id);
    return Number.isSafeInteger(n) && n > 0 && n < 2147483647 ? n : null;
  };
  const existe = async id => (await db.query(
    'SELECT 1 FROM biblioteca_materiais WHERE id_material = $1 AND ativo = true', [id])).rowCount > 0;

  // ---------- FILTROS ----------
  router.get('/filtros', seguro(async (req, res) => {
    const [ins, est, comp, fon] = await Promise.all([
      db.query(`SELECT DISTINCT trim(x) AS valor
                FROM biblioteca_materiais m, regexp_split_to_table(m.instrumento, '\\s*,\\s*') AS x
                WHERE m.ativo AND m.instrumento IS NOT NULL AND trim(x) <> '' ORDER BY 1`),
      db.query(`SELECT DISTINCT estilo AS valor FROM biblioteca_materiais
                WHERE ativo AND estilo IS NOT NULL AND estilo <> '' ORDER BY 1`),
      db.query(`SELECT DISTINCT compositor AS valor FROM biblioteca_materiais
                WHERE ativo AND compositor IS NOT NULL AND compositor <> '' ORDER BY 1 LIMIT 600`),
      db.query('SELECT DISTINCT fonte AS valor FROM biblioteca_materiais WHERE ativo ORDER BY 1')
    ]);
    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.json({
      instrumentos: ins.rows.map(r => r.valor), estilos: est.rows.map(r => r.valor),
      compositores: comp.rows.map(r => r.valor), fontes: fon.rows.map(r => r.valor)
    });
  }));

  // ---------- CATÁLOGO ----------
  router.get('/materiais', seguro(async (req, res) => {
    res.json(await consultar(db, usuarioDaRequisicao(req), req.query, 'catalogo'));
  }));

  router.get('/materiais/:id', seguro(async (req, res) => {
    const eu = usuarioDaRequisicao(req), id = idDaUrl(req);
    if (!id) return res.status(404).json({ erro: 'Material não encontrado.' });
    const { rows } = await db.query(
      `SELECT ${COLUNAS}, ${FLAGS('$1')} FROM biblioteca_materiais m WHERE m.id_material = $2 AND m.ativo = true`,
      [eu || 0, id]);
    if (!rows[0]) return res.status(404).json({ erro: 'Material não encontrado.' });
    res.json(formatar(rows[0]));
  }));

  // ---------- FAVORITOS ----------
  router.put('/materiais/:id/favorito', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const id = idDaUrl(req);
    if (!id || !(await existe(id))) return res.status(404).json({ erro: 'Material não encontrado.' });
    const r = await db.query('DELETE FROM biblioteca_favoritos WHERE id_usuario = $1 AND id_material = $2', [eu, id]);
    if (r.rowCount) return res.json({ favorito: false });
    await db.query(
      'INSERT INTO biblioteca_favoritos (id_usuario, id_material) VALUES ($1, $2) ON CONFLICT DO NOTHING', [eu, id]);
    res.json({ favorito: true });
  }));

  router.get('/favoritos', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    res.json(await consultar(db, eu, req.query, 'favoritos'));
  }));

  // ---------- HISTÓRICO E "ESTUDADO" ----------
  router.post('/materiais/:id/acesso', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const id = idDaUrl(req);
    if (!id || !(await existe(id))) return res.status(404).json({ erro: 'Material não encontrado.' });
    await db.query(
      `INSERT INTO biblioteca_historico (id_usuario, id_material) VALUES ($1, $2)
       ON CONFLICT (id_usuario, id_material)
       DO UPDATE SET ultimo_acesso = CURRENT_TIMESTAMP, acessos = biblioteca_historico.acessos + 1`, [eu, id]);
    res.json({ ok: true });
  }));

  router.put('/materiais/:id/estudado', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const id = idDaUrl(req);
    if (!id || !(await existe(id))) return res.status(404).json({ erro: 'Material não encontrado.' });
    const { rows } = await db.query(
      `INSERT INTO biblioteca_historico (id_usuario, id_material, estudado, estudado_em)
       VALUES ($1, $2, true, CURRENT_TIMESTAMP)
       ON CONFLICT (id_usuario, id_material)
       DO UPDATE SET estudado = NOT biblioteca_historico.estudado,
                     estudado_em = CASE WHEN biblioteca_historico.estudado THEN NULL ELSE CURRENT_TIMESTAMP END,
                     ultimo_acesso = CURRENT_TIMESTAMP
       RETURNING estudado`, [eu, id]);
    res.json({ estudado: rows[0].estudado });
  }));

  router.get('/historico', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    res.json(await consultar(db, eu, req.query, 'historico'));
  }));

  // ---------- COMPOSITOR (Open Opus, com cache no banco) ----------
  async function cacheLer(chave) {
    try {
      const { rows } = await db.query(
        `SELECT dados FROM biblioteca_cache WHERE chave = $1 AND atualizado_em > CURRENT_TIMESTAMP - interval '${CACHE_DIAS} days'`,
        [chave]);
      return rows[0] ? rows[0].dados : null;
    } catch (e) { return null; } // sem a tabela de cache, segue sem cache
  }
  async function cacheGravar(chave, dados) {
    try {
      await db.query(
        `INSERT INTO biblioteca_cache (chave, dados, atualizado_em) VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (chave) DO UPDATE SET dados = EXCLUDED.dados, atualizado_em = CURRENT_TIMESTAMP`,
        [chave, JSON.stringify(dados)]);
    } catch (e) { /* cache é opcional */ }
  }

  // Só aceita o compositor se o sobrenome do Open Opus bater com uma palavra do nome do catálogo.
  function escolher(compositores, palavras) {
    const set = new Set(palavras.map(norm));
    const candidatos = compositores.filter(c => set.has(norm(c.name)));
    if (!candidatos.length) return null;
    const pontos = c => norm(c.complete_name).split(/\s+/).filter(p => set.has(p)).length;
    return candidatos.sort((a, b) => pontos(b) - pontos(a))[0];
  }

  router.get('/compositores/:nome', seguro(async (req, res) => {
    const nome = texto(req.params.nome, 80);
    if (nome.length < 2) return res.status(400).json({ erro: 'Informe o nome do compositor.' });

    const chave = 'openopus:compositor:' + norm(nome);
    const guardado = await cacheLer(chave);
    res.set('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    if (guardado) return res.json(guardado);

    const palavras = [...new Set(nome.replace(/[,.]/g, ' ').split(/\s+/).filter(p => p.length >= 3))].slice(0, 3);
    let achado = null;
    try {
      for (const p of palavras) {
        const d = await abrirJson(`${OPENOPUS}/composer/list/search/${encodeURIComponent(p)}.json`);
        const lista = d && d.status && String(d.status.success) === 'true' && Array.isArray(d.composers) ? d.composers : [];
        achado = escolher(lista, palavras);
        if (achado) break;
      }
    } catch (e) {
      console.error('OPEN OPUS:', e.message);
      return res.status(502).json({ erro: 'Não foi possível consultar o Open Opus agora.' });
    }

    const saida = achado
      ? {
          encontrado: true, nome: achado.complete_name || achado.name, sobrenome: achado.name,
          epoca: EPOCAS[achado.epoch] || achado.epoch || null,
          nascimento: achado.birth ? String(achado.birth).slice(0, 4) : null,
          morte: achado.death ? String(achado.death).slice(0, 4) : null,
          fonte: 'Open Opus', urlFonte: 'https://openopus.org/'
        }
      : { encontrado: false };
    await cacheGravar(chave, saida);
    res.json(saida);
  }));

  return router;
};