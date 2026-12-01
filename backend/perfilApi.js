/* perfilApi.js – NoteWave – Perfil completo: bio, seguir e seguidores (Express + PostgreSQL)
   Uso no server.js:  app.use('/api/perfil', require('./perfilApi')(db));  */
   const express = require('express');
   const jwt = require('jsonwebtoken');
   
   const SEGREDO = process.env.JWT_SECRET;
   const BIO_MAX = 200;
   
   function usuarioDaRequisicao(req) {
     const h = req.headers.authorization || '';
     if (!h.startsWith('Bearer ')) return null;
     try {
       const p = jwt.verify(h.slice(7), SEGREDO);
       return Number(p.id_usuario ?? p.id) || null;
     } catch (e) { return null; }
   }
   
   const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
   const escaparRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
   
   // Devolve uma mensagem se a bio não puder ser usada, ou null se estiver tudo certo
   async function problemaNaBio(db, texto) {
     const t = semAcento(texto);
     const colado = t.replace(/[\s.\-()]/g, '');
     if (/https?:|www\.|\.(com|net|org|br|io|me|gg|ly)\b/.test(t) || t.includes('@') || /\d{8,}/.test(colado)) {
       return 'Por segurança, não coloque links, e-mails, @ ou telefones na bio.';
     }
     const { rows } = await db.query('SELECT palavra FROM palavras_moderacao WHERE ativa');
     for (const r of rows) {
       const re = new RegExp('(^|[^a-z0-9])' + escaparRegex(semAcento(r.palavra)) + '([^a-z0-9]|$)');
       if (re.test(t)) return 'Sua bio tem uma palavra que não pode ser usada no NoteWave. Tente escrever de outro jeito.';
     }
     return null;
   }
   
   // Dias seguidos de estudo (fuso de São Paulo). Se ainda não estudou hoje, conta a partir de ontem.
   function sequenciaDeDias(dias) {
     const set = new Set(dias.filter(d => typeof d === 'string'));
     const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
     const d = new Date(hoje + 'T12:00:00Z');
     const iso = x => x.toISOString().slice(0, 10);
     if (!set.has(iso(d))) d.setUTCDate(d.getUTCDate() - 1);
     let n = 0;
     while (set.has(iso(d)) && n < 3650) { n++; d.setUTCDate(d.getUTCDate() - 1); }
     return n;
   }
   
   module.exports = function (db) {
     const router = express.Router();
     const seguro = fn => (req, res) => fn(req, res).catch(e => {
       console.error('ERRO NO PERFIL:', e);
       res.status(500).json({ erro: 'Erro no servidor. Tente de novo.' });
     });
     const exigir = (req, res) => {
       const id = usuarioDaRequisicao(req);
       if (!id) res.status(401).json({ erro: 'Entre na sua conta para fazer isso.' });
       return id;
     };
     router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
   
     // $1 = quem está olhando
     const EU_SIGO = `EXISTS (SELECT 1 FROM seguidores x WHERE x.id_seguidor = $1 AND x.id_seguido = u.id_usuario)`;
   
     // ---------- BUSCAR PESSOAS (precisa vir antes de '/:id') ----------
     router.get('/busca', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const q = String(req.query.q || '').trim().slice(0, 40);
       if (q.length < 2) return res.json([]);
       const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
       const { rows } = await db.query(
         `SELECT u.id_usuario AS id, u.nome, u.foto, (u.papel = 'equipe') AS equipe, false AS eu, ${EU_SIGO} AS "euSigo"
          FROM usuarios u
          WHERE u.nome ILIKE $2 AND u.id_usuario <> $1
          ORDER BY u.nome LIMIT 20`, [eu, like]);
       res.json(rows);
     }));
   
     // ---------- EDITAR MINHA BIO ----------
     router.put('/me/bio', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const bio = String((req.body || {}).bio ?? '').replace(/\s+/g, ' ').trim();
       if ([...bio].length > BIO_MAX) return res.status(400).json({ erro: `A bio pode ter no máximo ${BIO_MAX} caracteres.` });
       if (bio) {
         const problema = await problemaNaBio(db, bio);
         if (problema) return res.status(400).json({ erro: problema });
       }
       await db.query('UPDATE usuarios SET bio = $1 WHERE id_usuario = $2', [bio, eu]);
       res.json({ bio });
     }));
   
     // ---------- VER UM PERFIL ('me' = o meu) ----------
     router.get('/:id', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const id = req.params.id === 'me' ? eu : Number(req.params.id);
       if (!Number.isInteger(id)) return res.status(400).json({ erro: 'Perfil inválido.' });
   
       const { rows: [p] } = await db.query(
         `SELECT u.id_usuario AS id, u.nome, u.foto, u.bio, u.termos_aceitos_em AS desde,
                 (u.papel = 'equipe') AS equipe,
                 COALESCE(r.saldo, 0)::int AS moedas,
                 (SELECT COUNT(*)::int FROM seguidores WHERE id_seguido = u.id_usuario) AS seguidores,
                 (SELECT COUNT(*)::int FROM seguidores WHERE id_seguidor = u.id_usuario) AS seguindo,
                 ${EU_SIGO} AS "euSigo"
          FROM usuarios u LEFT JOIN runner_estado r ON r.id_usuario = u.id_usuario
          WHERE u.id_usuario = $2`, [eu, id]);
       if (!p) return res.status(404).json({ erro: 'Perfil não encontrado.' });
   
       const { rows: [pr] } = await db.query(
         `SELECT valor FROM progresso_usuario WHERE id_usuario = $1 AND chave = 'noteWave_diasEstudo'`, [id]);
       let dias = [];
       try { dias = JSON.parse(pr && pr.valor); } catch (e) {}
       if (!Array.isArray(dias)) dias = [];
   
       res.json({ ...p, souEu: id === eu, sequencia: sequenciaDeDias(dias) });
     }));
   
     // ---------- SEGUIR / DEIXAR DE SEGUIR ----------
     router.post('/:id/seguir', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const id = Number(req.params.id);
       if (!Number.isInteger(id) || id === eu) return res.status(400).json({ erro: 'Não é possível seguir este perfil.' });
       const { rowCount } = await db.query('SELECT 1 FROM usuarios WHERE id_usuario = $1', [id]);
       if (!rowCount) return res.status(404).json({ erro: 'Perfil não encontrado.' });
       await db.query(
         'INSERT INTO seguidores (id_seguidor, id_seguido) VALUES ($1, $2) ON CONFLICT DO NOTHING', [eu, id]);
       res.json({ ok: true });
     }));
   
     router.delete('/:id/seguir', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const id = Number(req.params.id);
       if (!Number.isInteger(id)) return res.status(400).json({ erro: 'Perfil inválido.' });
       await db.query('DELETE FROM seguidores WHERE id_seguidor = $1 AND id_seguido = $2', [eu, id]);
       res.json({ ok: true });
     }));
   
     // ---------- LISTAS: quem segue / quem é seguido ----------
     const lista = quem => seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const id = req.params.id === 'me' ? eu : Number(req.params.id);
       if (!Number.isInteger(id)) return res.status(400).json({ erro: 'Perfil inválido.' });
       const [junta, filtro] = quem === 'seguidores' ? ['s.id_seguidor', 's.id_seguido'] : ['s.id_seguido', 's.id_seguidor'];
       const { rows } = await db.query(
         `SELECT u.id_usuario AS id, u.nome, u.foto, (u.papel = 'equipe') AS equipe,
                 (u.id_usuario = $1) AS eu, ${EU_SIGO} AS "euSigo"
          FROM seguidores s JOIN usuarios u ON u.id_usuario = ${junta}
          WHERE ${filtro} = $2
          ORDER BY s.criado_em DESC LIMIT 200`, [eu, id]);
       res.json(rows);
     });
     router.get('/:id/seguidores', lista('seguidores'));
     router.get('/:id/seguindo', lista('seguindo'));
   
     return router;
   };