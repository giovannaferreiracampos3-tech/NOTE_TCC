/* perfilApi.js – NoteWave – Perfil completo: bio, seguir e seguidores (Express + PostgreSQL)
   Também entrega: recorde de sequência, sequência de desafios, progresso geral,
   título por nível, instrumento/gênero favoritos e privacidade do perfil.
   Uso no server.js:  app.use('/api/perfil', require('./perfilApi')(db));  */
   const express = require('express');
   const jwt = require('jsonwebtoken');
   const { lerDias, sequenciaDeDias, registrarRecorde } = require('./sequencia');
   
   // Regras de desafios do Runner (o runnerApi já carrega; o require é só garantia)
   global.window = global.window || {};
   require('./regras/desafios.js');
   const D = (global.window.NWRunner || {}).desafios;
   
   const SEGREDO = process.env.JWT_SECRET;
   const BIO_MAX = 200;
   
   // ---------- opções fixas (o servidor só aceita o que está nestas listas) ----------
   const INSTRUMENTOS = [
     { nome: 'Violão', icone: '🎸' }, { nome: 'Guitarra', icone: '🎸' }, { nome: 'Baixo', icone: '🎸' },
     { nome: 'Ukulele', icone: '🪕' }, { nome: 'Piano', icone: '🎹' }, { nome: 'Teclado', icone: '🎹' },
     { nome: 'Bateria', icone: '🥁' }, { nome: 'Violino', icone: '🎻' }, { nome: 'Saxofone', icone: '🎷' },
     { nome: 'Trompete', icone: '🎺' }, { nome: 'Flauta', icone: '🎶' }, { nome: 'Canto', icone: '🎤' },
     { nome: 'Outro', icone: '🎼' }
   ];
   const GENEROS = [
     'MPB', 'Pop', 'Rock', 'Sertanejo', 'Samba', 'Pagode', 'Forró', 'Funk', 'Rap / Hip hop',
     'Jazz', 'Blues', 'Clássica', 'Gospel', 'Eletrônica', 'Reggae', 'Outro'
   ];
   const PRIVACIDADES = ['publico', 'seguidores', 'privado'];
   
   // Título que cada pessoa escolhe para aparecer embaixo do nome. Mude os nomes à vontade.
   const PAPEIS = [
     'Cantor(a)', 'Instrumentista', 'Músico(a)', 'Compositor(a)', 'Produtor(a) musical',
     'Regente', 'Professor(a) de música', 'Estudante de música', 'Apaixonado(a) por música'
   ];
   
   // Quantas lições existem em cada clave (licoesDeNotasSol.length e licoesDeNotasFa.length do front).
   // Se você adicionar ou remover lições, mude estes números. Se algum for 0, o progresso geral some do perfil social.
   const TOTAL_LICOES = { sol: 14, fa: 14 };
   const VALOR_ATIVIDADE = 25;
   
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
   
   // ---------- cálculos que dependem do progresso salvo na conta ----------
   
   // Mesmas regras das medalhas do front (perfil.js / medalhas.html)
   function contarMedalhas(mapa) {
     let modulos = {};
     try { modulos = JSON.parse(mapa.get('progressoModulos')) || {}; } catch (e) { /* sem progresso salvo */ }
     const recife = ['ouvir', 'pauta', 'sobe', 'teoria'].every(id => Number(mapa.get('status_mar_' + id)) === 3);
     return [
       mapa.get('medalha_clave_sol') === 'true' || modulos.modulo1 === 100,
       mapa.get('medalha_clave_fa') === 'true' || modulos.modulo2 === 100,
       mapa.get('medalha_recife') === 'true' || recife
     ].filter(Boolean).length;
   }
   
   // Mesma conta do painel: 4 atividades de 25% (leitura Sol, lições Sol, leitura Fá, lições Fá)
   function progressoGeral(mapa) {
     if (!TOTAL_LICOES.sol || !TOTAL_LICOES.fa) return null;
     const feitas = prefixo => {
       let n = 0;
       for (const [chave, valor] of mapa) if (chave.startsWith(prefixo) && valor) n++;
       return n;
     };
     const parte = (n, total) => Math.min(n / total, 1) * VALOR_ATIVIDADE;
     const total =
       (mapa.get('status_leitura_sol_concluida') === 'true' ? VALOR_ATIVIDADE : 0) +
       parte(feitas('status_sol_concluido_licao_'), TOTAL_LICOES.sol) +
       (mapa.get('status_leitura_fa_concluida') === 'true' ? VALOR_ATIVIDADE : 0) +
       parte(feitas('status_fa_concluido_licao_'), TOTAL_LICOES.fa);
     return Math.round(total);
   }
   
   // Coluna JSON do Runner pode vir como texto ou já como objeto
   function lerJson(t) {
     if (t == null) return null;
     if (typeof t !== 'string') return t;
     try { return JSON.parse(t); } catch (e) { return null; }
   }
   
   // Dias seguidos cumprindo desafios (mesma regra do runnerApi.js)
   function sequenciaDesafios(bruto) {
     const s = lerJson(bruto), st = s && s.streak;
     if (!st || !D) return 0;
     const hoje = D.chaveDia();
     return (st.ultimo === hoje || st.ultimo === D.diaAnterior(hoje)) ? (st.n | 0) : 0;
   }
   
   const acharInstrumento = nome => INSTRUMENTOS.find(i => i.nome === nome) || null;
   
   // Quem pode ver o perfil completo?
   const podeVer = (souEu, privacidade, euSigo) =>
     souEu || privacidade === 'publico' || (privacidade === 'seguidores' && !!euSigo);
   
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
   
     // ---------- OPÇÕES DOS SELECTS (precisa vir antes de '/:id') ----------
     router.get('/opcoes', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       res.json({ instrumentos: INSTRUMENTOS, generos: GENEROS, papeis: PAPEIS, privacidades: PRIVACIDADES });
     }));
   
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
   
     // ---------- EDITAR TÍTULO, INSTRUMENTO E GÊNERO FAVORITOS ----------
     router.put('/me/gostos', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const b = req.body || {};
       const papel = String(b.papel ?? '').trim();
       const instrumento = String(b.instrumento ?? '').trim();
       const genero = String(b.genero ?? '').trim();
       if (papel && !PAPEIS.includes(papel)) return res.status(400).json({ erro: 'Título inválido.' });
       if (instrumento && !acharInstrumento(instrumento)) return res.status(400).json({ erro: 'Instrumento inválido.' });
       if (genero && !GENEROS.includes(genero)) return res.status(400).json({ erro: 'Gênero inválido.' });
       await db.query('UPDATE usuarios SET papel_musical = $1, instrumento = $2, genero = $3 WHERE id_usuario = $4',
         [papel || null, instrumento || null, genero || null, eu]);
       res.json({ titulo: papel || null, instrumento: acharInstrumento(instrumento), genero: genero || null });
     }));
   
     // ---------- EDITAR PRIVACIDADE ----------
     router.put('/me/privacidade', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const privacidade = String((req.body || {}).privacidade ?? '');
       if (!PRIVACIDADES.includes(privacidade)) return res.status(400).json({ erro: 'Opção de privacidade inválida.' });
       await db.query('UPDATE usuarios SET privacidade = $1 WHERE id_usuario = $2', [privacidade, eu]);
       res.json({ privacidade });
     }));

     // ---------- AVATAR (escolhas do editor ficam na conta) ----------
const CHAVES_AVATAR = ['pele', 'formato', 'detalhe', 'olhos', 'sobrancelha', 'boca', 'cabelo', 'corCabelo',
    'barba', 'oculos', 'acess', 'roupa', 'corRoupa', 'fundo', 'estampa'];
  
  router.get('/me/avatar', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const { rows: [u] } = await db.query('SELECT avatar_config FROM usuarios WHERE id_usuario = $1', [eu]);
    res.json({ config: (u && u.avatar_config) || null });
  }));
  
  router.put('/me/avatar', seguro(async (req, res) => {
    const eu = exigir(req, res); if (!eu) return;
    const c = (req.body || {}).config;
    if (!c || typeof c !== 'object') return res.status(400).json({ erro: 'Avatar inválido.' });
    const limpo = {};
    for (const k of CHAVES_AVATAR) {
      const v = c[k];
      if (!Number.isInteger(v) || v < 0 || v > 200) return res.status(400).json({ erro: 'Avatar inválido.' });
      limpo[k] = v;
    }
    await db.query('UPDATE usuarios SET avatar_config = $1 WHERE id_usuario = $2', [JSON.stringify(limpo), eu]);
    res.json({ config: limpo });
  }));
   
     // ---------- VER UM PERFIL ('me' = o meu) ----------
     router.get('/:id', seguro(async (req, res) => {
       const eu = exigir(req, res); if (!eu) return;
       const id = req.params.id === 'me' ? eu : Number(req.params.id);
       if (!Number.isInteger(id)) return res.status(400).json({ erro: 'Perfil inválido.' });
   
       const { rows: [p] } = await db.query(
         `SELECT u.id_usuario AS id, u.nome, u.foto, u.bio, u.termos_aceitos_em AS desde,
                 (u.papel = 'equipe') AS equipe,
                 u.privacidade, u.recorde_sequencia AS recorde, u.instrumento, u.genero, u.papel_musical,
                 COALESCE(r.saldo, 0)::int AS moedas,
                 r.desafios AS desafios_raw,
                 (SELECT COUNT(*)::int FROM seguidores WHERE id_seguido = u.id_usuario) AS seguidores,
                 (SELECT COUNT(*)::int FROM seguidores WHERE id_seguidor = u.id_usuario) AS seguindo,
                 ${EU_SIGO} AS "euSigo"
          FROM usuarios u LEFT JOIN runner_estado r ON r.id_usuario = u.id_usuario
          WHERE u.id_usuario = $2`, [eu, id]);
       if (!p) return res.status(404).json({ erro: 'Perfil não encontrado.' });
   
       const souEu = id === eu;
   
       // Perfil fechado para quem está olhando: só o básico
       if (!podeVer(souEu, p.privacidade, p.euSigo)) {
         return res.json({
           id: p.id, nome: p.nome, foto: p.foto, equipe: p.equipe,
           seguidores: p.seguidores, seguindo: p.seguindo, euSigo: p.euSigo,
           privacidade: p.privacidade, souEu: false, restrito: true
         });
       }
   
       // Só as chaves que este perfil usa (o caderno e outros textos grandes ficam de fora)
       const { rows: linhas } = await db.query(
         `SELECT chave, valor FROM progresso_usuario
          WHERE id_usuario = $1 AND (chave ~ '^(status_|medalha_)' OR chave IN ('noteWave_diasEstudo', 'progressoModulos'))`, [id]);
       const mapa = new Map(linhas.map(l => [l.chave, l.valor]));
   
       const dias = lerDias(mapa.get('noteWave_diasEstudo'));
       const sequencia = sequenciaDeDias(dias);
       const recordeSalvo = souEu ? await registrarRecorde(db, id, mapa.get('noteWave_diasEstudo')) : p.recorde;
       const medalhas = contarMedalhas(mapa);
   
       const { desafios_raw, papel_musical, ...publico } = p;
       res.json({
         ...publico,
         souEu, restrito: false,
         sequencia,
         recorde: Math.max(recordeSalvo, sequencia),
         sequenciaDesafios: sequenciaDesafios(desafios_raw),
         medalhas,
         titulo: papel_musical || null,
         progressoGeral: progressoGeral(mapa),
         instrumento: acharInstrumento(p.instrumento),
         genero: p.genero || null
       });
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
   
       // As listas seguem a privacidade do perfil
       const { rows: [alvo] } = await db.query(
         `SELECT u.privacidade, ${EU_SIGO} AS "euSigo" FROM usuarios u WHERE u.id_usuario = $2`, [eu, id]);
       if (!alvo) return res.status(404).json({ erro: 'Perfil não encontrado.' });
       if (!podeVer(id === eu, alvo.privacidade, alvo.euSigo)) {
         return res.status(403).json({ erro: 'Este perfil é privado.' });
       }
   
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