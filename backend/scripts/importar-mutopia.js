/* importar-mutopia.js – importa METADADOS e LINKS do Mutopia Project para biblioteca_materiais.
   Não baixa PDFs nem MIDIs: o NoteWave guarda só os dados e os links para os arquivos originais.

   Como usar (dentro da pasta backend, onde está o .env com DATABASE_URL):

     1) Teste sem gravar nada (mostra o que o script entendeu de cada peça):
          node scripts/importar-mutopia.js --teste --de 23 --ate 25

     2) Importar uma faixa pequena:
          node scripts/importar-mutopia.js --de 1 --ate 60

     3) Importar tudo (leva um tempo; pode parar e rodar de novo: o que já existe é pulado):
          node scripts/importar-mutopia.js

   Opções:  --atualizar  reprocessa também as peças que já estão no banco
            --espera 600 pausa entre pedidos, em milissegundos (padrão 600)
            --vazios 60  para sozinho depois de tantos números seguidos sem peça (padrão 60)
   Variável opcional: MUTOPIA_BASE (padrão https://www.mutopiaproject.org)

   Regras seguidas: a licença é copiada do que o Mutopia informa; peça sem licença legível é pulada
   (nunca inventamos licença); e-mails dos editores não são guardados. */
   const path = require('path');

   const BASE = (process.env.MUTOPIA_BASE || 'https://www.mutopiaproject.org').replace(/\/+$/, '');
   const UA = 'NoteWave-Biblioteca/1.0 (projeto educacional; importa metadados do Mutopia)';
   
   // ---------- texto ----------
   const NOMEADAS = {
     amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
     lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', szlig: 'ß', aelig: 'æ', AElig: 'Æ', oslash: 'ø', Oslash: 'Ø', copy: '©'
   };
   (() => { // letras acentuadas: agrave, eacute, ccedil, ntilde, aring...
     const marcas = { grave: '\u0300', acute: '\u0301', circ: '\u0302', tilde: '\u0303', uml: '\u0308', cedil: '\u0327', ring: '\u030A' };
     for (const b of 'aeiouyAEIOUYnNcC') {
       for (const [nome, marca] of Object.entries(marcas)) {
         const c = (b + marca).normalize('NFC');
         if (c.length === 1) NOMEADAS[b + nome] = c;
       }
     }
   })();
   
   function decodificar(s) {
     return String(s || '')
       .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
       .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
       .replace(/&([A-Za-z]+);/g, (m, n) => (n in NOMEADAS ? NOMEADAS[n] : m));
   }
   const semTags = s => decodificar(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
   const util = v => (v && !/^(n\/a|not known|unknown|none|-)$/i.test(v.trim()) ? v.trim() : null);
   
   const ROTULOS = ['Instrument(s):', 'Style:', 'Lyricist(s):', 'Arranger(s):', 'Opus:', 'Date of composition:', 'Source:',
     'Copyright:', 'Last updated:', 'Music ID Number:', 'Typeset using:', 'Part of the following collections:', 'Maintainer:', 'Download:'];
   const RE_ROTULOS = new RegExp('(' + ROTULOS.map(r => r.replace(/[()]/g, '\\$&')).join('|') + ')', 'i');
   const ehRotulo = l => ROTULOS.some(r => l.toLowerCase().startsWith(r.toLowerCase()));
   
   function campo(linhas, rotulo) {
     for (let i = 0; i < linhas.length; i++) {
       if (!linhas[i].toLowerCase().startsWith(rotulo.toLowerCase())) continue;
       let v = linhas[i].slice(rotulo.length).trim();
       if (!v && i + 1 < linhas.length && !ehRotulo(linhas[i + 1])) v = linhas[i + 1];
       v = v.split(RE_ROTULOS)[0].trim();   // se outro rótulo veio colado na mesma linha, corta antes dele
       return v || null;
     }
     return null;
   }
   
   // ---------- leitura de uma página piece-info.cgi ----------
   function parsePagina(html, urlPagina, id) {
     const titulosTag = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
     const h2 = (html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1];
     const h4 = (html.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i) || [])[1];
   
     let titulo = semTags(h2);
     let compositor = null;
     const deH4 = semTags(h4);
     if (/^by\s+/i.test(deH4)) compositor = deH4.replace(/^by\s+/i, '');
     if (!titulo || !compositor) {
       const t = semTags(titulosTag), i = t.lastIndexOf(', by ');
       if (i > 0) { titulo = titulo || t.slice(0, i); compositor = compositor || t.slice(i + 5); }
     }
     compositor = compositor ? compositor.replace(/\s*\([^)]*\)\s*$/, '').trim() : null; // tira "(1868–1917)"
   
     const texto = decodificar(
       html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
         .replace(/<(br|\/p|\/td|\/th|\/tr|\/li|\/h[1-6]|\/div|\/table|\/ul)[^>]*>/gi, '\n')
         .replace(/<[^>]+>/g, ''));
     const linhas = texto.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
   
     const instrumento = util(campo(linhas, 'Instrument(s):'));
     const estilo = util(campo(linhas, 'Style:'));
     const licenca = util(campo(linhas, 'Copyright:'));
     if (!titulo || !instrumento) return null;            // página sem peça (número vazio ou erro)
   
     // links dos arquivos (resolve endereços relativos)
     const links = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m => {
       try { return new URL(decodificar(m[1]), urlPagina).href; } catch (e) { return ''; }
     }).filter(Boolean);
     const pdfs = links.filter(l => /\.pdf(\?|#|$)/i.test(l));
     const urlPdf = pdfs.find(l => /-a4\.pdf/i.test(l)) || pdfs[0] || null;
     const urlMidi = links.find(l => /\.midi?(\?|#|$)/i.test(l)) || null;
     const previa = (html.match(/src\s*=\s*["']([^"']*preview[^"']*)["']/i) || [])[1];
     let urlPrevia = null;
     if (previa) { try { urlPrevia = new URL(decodificar(previa), urlPagina).href; } catch (e) { /* sem prévia */ } }
   
     // editor: só o nome, sem e-mail nem site
     const edBruto = campo(linhas, 'Maintainer:') || '';
     const editor = edBruto.replace(/\S+\s*\(at\)\s*\S+/gi, '').replace(/\S+@\S+/g, '').replace(/https?:\S+/g, '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
   
     const partes = [];
     const arr = util(campo(linhas, 'Arranger(s):')), letra = util(campo(linhas, 'Lyricist(s):'));
     const opus = util(campo(linhas, 'Opus:')), data = util(campo(linhas, 'Date of composition:'));
     const origem = util(campo(linhas, 'Source:')), colecao = util(campo(linhas, 'Part of the following collections:'));
     if (arr) partes.push('Arranjo: ' + arr);
     if (letra) partes.push('Letra: ' + letra);
     if (opus) partes.push('Opus: ' + opus);
     if (data) partes.push('Composição: ' + data);
     if (origem) partes.push('Edição de origem: ' + origem);
     if (colecao) partes.push('Coleção: ' + colecao);
   
     return {
       fonte: 'mutopia', id_externo: String(id), tipo: 'partitura',
       titulo: titulo.slice(0, 250), compositor: compositor ? compositor.slice(0, 250) : null,
       instrumento: instrumento.slice(0, 250), estilo: estilo ? estilo.slice(0, 250) : null,
       descricao: partes.length ? partes.join('. ') + '.' : null,
       licenca: licenca ? licenca.slice(0, 250) : null,
       atribuicao: editor ? ('Editado por ' + editor + ' (Mutopia Project)').slice(0, 250) : 'Mutopia Project',
       url_fonte: urlPagina, url_pdf: urlPdf, url_midi: urlMidi, url_previa: urlPrevia
     };
   }
   
   // ---------- rede ----------
   async function baixar(url) {
     const ctrl = new AbortController();
     const t = setTimeout(() => ctrl.abort(), 20000);
     try {
       const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'follow' });
       if (r.status === 404) return { status: 404 };
       if (!r.ok) throw new Error('HTTP ' + r.status);
       const buf = await r.arrayBuffer();
       let cs = ((r.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1];
       if (!cs) cs = (Buffer.from(buf).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || 'utf-8';
       let html;
       try { html = new TextDecoder(cs).decode(buf); } catch (e) { html = new TextDecoder('utf-8').decode(buf); }
       return { status: r.status, html };
     } finally { clearTimeout(t); }
   }
   const dormir = ms => new Promise(r => setTimeout(r, ms));
   
   async function baixarComTentativas(url) {
     let ultimo;
     for (let i = 0; i < 3; i++) {
       try { return await baixar(url); } catch (e) { ultimo = e; await dormir(1500 * (i + 1)); }
     }
     throw ultimo;
   }
   
   function lerArgs() {
     const a = process.argv.slice(2), pega = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : undefined; };
     return {
       teste: a.includes('--teste'), atualizar: a.includes('--atualizar'),
       de: parseInt(pega('de'), 10) || 1, ate: parseInt(pega('ate'), 10) || 2600,
       espera: parseInt(pega('espera'), 10) || 600, vazios: parseInt(pega('vazios'), 10) || 60
     };
   }
   
   const SQL_GRAVAR = `
     INSERT INTO biblioteca_materiais
       (fonte, id_externo, tipo, titulo, compositor, instrumento, estilo, descricao, licenca, atribuicao,
        url_fonte, url_pdf, url_midi, url_previa)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (fonte, id_externo) DO UPDATE SET
       titulo = EXCLUDED.titulo, compositor = EXCLUDED.compositor, instrumento = EXCLUDED.instrumento,
       estilo = EXCLUDED.estilo, descricao = EXCLUDED.descricao, licenca = EXCLUDED.licenca,
       atribuicao = EXCLUDED.atribuicao, url_fonte = EXCLUDED.url_fonte, url_pdf = EXCLUDED.url_pdf,
       url_midi = EXCLUDED.url_midi, url_previa = EXCLUDED.url_previa, atualizado_em = CURRENT_TIMESTAMP
     RETURNING (xmax = 0) AS novo`;   // dificuldade e "ativo" nunca são sobrescritos
   
   async function main() {
     const o = lerArgs();
     let pool = null, existentes = new Set();
     if (!o.teste) {
       require('dotenv').config();
       const { Pool } = require('pg');
       const usaSupabase = (process.env.DATABASE_URL || '').includes('supabase');
       pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: usaSupabase ? { rejectUnauthorized: false } : false });
       const r = await pool.query("SELECT id_externo FROM biblioteca_materiais WHERE fonte = 'mutopia'");
       existentes = new Set(r.rows.map(x => x.id_externo));
       console.log('Já no banco (Mutopia):', existentes.size);
     }
   
     let vazios = 0, novos = 0, atualizados = 0, pulados = 0, semLicenca = 0, falhas = 0;
     for (let id = o.de; id <= o.ate; id++) {
       if (!o.teste && !o.atualizar && existentes.has(String(id))) { pulados++; vazios = 0; continue; }
       const url = BASE + '/cgibin/piece-info.cgi?id=' + id;
       try {
         const r = await baixarComTentativas(url);
         const peca = r.status === 404 ? null : parsePagina(r.html, url, id);
         if (!peca) {
           vazios++;
           if (vazios >= o.vazios) { console.log('Parando: ' + vazios + ' números seguidos sem peça.'); break; }
         } else {
           vazios = 0;
           if (!peca.licenca) { semLicenca++; console.log('#' + id + ' pulada (licença não encontrada): ' + peca.titulo); }
           else if (o.teste) console.log('#' + id, JSON.stringify(peca, null, 2));
           else {
             const g = await pool.query(SQL_GRAVAR, [peca.fonte, peca.id_externo, peca.tipo, peca.titulo, peca.compositor,
               peca.instrumento, peca.estilo, peca.descricao, peca.licenca, peca.atribuicao, peca.url_fonte, peca.url_pdf,
               peca.url_midi, peca.url_previa]);
             if (g.rows[0].novo) novos++; else atualizados++;
             console.log('#' + id + ' ' + (g.rows[0].novo ? 'novo       ' : 'atualizado ') + peca.titulo + ' – ' + (peca.compositor || '?') + ' [' + peca.instrumento + ']');
           }
         }
       } catch (e) {
         falhas++; console.error('#' + id + ' falhou: ' + e.message);
       }
       await dormir(o.espera);
     }
     console.log('\nResumo: ' + novos + ' novas, ' + atualizados + ' atualizadas, ' + pulados + ' já existiam, ' +
       semLicenca + ' sem licença, ' + falhas + ' falhas.');
     if (pool) await pool.end();
   }
   
   module.exports = { parsePagina, decodificar };
   if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });