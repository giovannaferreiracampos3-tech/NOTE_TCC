/* NoteWave – Biblioteca Musical (js/biblioteca.js)
   Mesmo padrão do journal.js: uma página só, com rotas por hash.
     #/                       início
     #/explorar?q=&instrumento=&estilo=&compositor=&dificuldade=&formato=&fonte=&ordem=
     #/material/12           página da peça
     #/favoritos             #/historico  (login)
   Login: lê o token em localStorage('token') e envia em "Authorization: Bearer".
   Se a API estiver em outro endereço, defina antes deste script:
     window.NW_BIB_API = 'https://note-tcc-backend.vercel.app/api/biblioteca' */
     (() => {
        'use strict';
      
        const API = window.NW_BIB_API || 'https://note-tcc-backend.vercel.app/api/biblioteca';
        const OSMD_URL = 'https://cdn.jsdelivr.net/npm/opensheetmusicdisplay@1.9.2/build/opensheetmusicdisplay.min.js';
        const POR_PAGINA = 24;
      
        // Os dados do Mutopia vêm em inglês. Aqui só traduzimos o que aparece na tela; os filtros continuam usando o valor original.
        // (aceita plural: "Bassoons", "French Horns", "Oboes"...)
        const INSTRUMENTOS_PT = [
          [/string quartet/gi, 'Quarteto de cordas'], [/string orchestra/gi, 'Orquestra de cordas'], [/trombone quartet/gi, 'Quarteto de trombones'],
          [/\bvoices?\b/gi, 'Voz'], [/\bguitars?\b/gi, 'Violão/guitarra'], [/\bviolins?\b/gi, 'Violino'], [/\bviolas?\b/gi, 'Viola'],
          [/\bcellos?\b/gi, 'Violoncelo'], [/\b(?:double basses?|contrabass(?:es)?)\b/gi, 'Contrabaixo'], [/\bflutes?\b/gi, 'Flauta'],
          [/\brecorders?\b/gi, 'Flauta doce'], [/\boboes?\b/gi, 'Oboé'], [/\bclarinets?\b/gi, 'Clarinete'], [/\bbassoons?\b/gi, 'Fagote'],
          [/\bfrench horns?\b/gi, 'Trompa'], [/\bhorns?\b/gi, 'Trompa'], [/\btrumpets?\b/gi, 'Trompete'], [/\btrombones?\b/gi, 'Trombone'],
          [/\btubas?\b/gi, 'Tuba'], [/\bharps?\b/gi, 'Harpa'], [/\borgans?\b/gi, 'Órgão'], [/\bharpsichords?\b/gi, 'Cravo'],
          [/\blutes?\b/gi, 'Alaúde'], [/\bmandolins?\b/gi, 'Bandolim'], [/\baccordions?\b/gi, 'Acordeão'], [/\bsaxophones?\b/gi, 'Saxofone'],
          [/\bchoir\b/gi, 'Coro'], [/\borchestra\b/gi, 'Orquestra'], [/\bpercussion\b/gi, 'Percussão'], [/\btimpani\b/gi, 'Tímpanos'],
          [/\bkeyboard\b/gi, 'Teclado'], [/\bduet\b/gi, 'Dueto'], [/\bin (?=[A-G]\b)/g, 'em ']
        ];
        const ESTILOS_PT = { baroque: 'Barroco', classical: 'Clássico', romantic: 'Romântico', renaissance: 'Renascimento', modern: 'Moderno', folk: 'Folclórico', hymn: 'Hino', medieval: 'Medieval', jazz: 'Jazz' };
        const instrPt = t => INSTRUMENTOS_PT.reduce((acc, [re, pt]) => acc.replace(re, pt),
          String(t || '').replace(/(^|[\s,(])'+(?=[A-Za-z])/g, '$1'));   // tira o apóstrofo de "'Cello"
        const instrCurto = t => {
          const s = instrPt(t);
          if (s.length <= 42) return s;
          return /orquestra/i.test(s) ? 'Orquestra' : s.slice(0, 40).replace(/[,\s]+\S*$/, '') + '…';
        };
        const estiloPt = t => ESTILOS_PT[String(t || '').trim().toLowerCase()] || t;
      
        const FONTES = { mutopia: 'Mutopia Project', openscore: 'OpenScore', notewave: 'NoteWave' };
        const DIFICULDADES = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };
        const CAMPOS = {
          instrumento: '#fInstrumento', estilo: '#fEstilo', compositor: '#fCompositor',
          dificuldade: '#fDificuldade', formato: '#fFormato', fonte: '#fFonte', ordem: '#fOrdem'
        };
      
        const $ = s => document.querySelector(s);
        const el = (tag, cls, txt) => {
          const e = document.createElement(tag);
          if (cls) e.className = cls;
          if (txt != null) e.textContent = txt;
          return e;
        };
        const icone = nome => {
          const i = el('i', /^ph(-fill)? /.test(nome) ? nome : 'ph ' + nome);
          i.setAttribute('aria-hidden', 'true');
          return i;
        };
        const logado = () => !!localStorage.getItem('token');
        const urlSegura = u => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
        const dataBR = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
        const semMovimento = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
        function toast(msg) {
          const t = el('div', 'bb-toast', msg);
          t.setAttribute('role', 'status');
          document.body.appendChild(t);
          setTimeout(() => t.remove(), 3200);
        }
      
        async function api(caminho, o = {}) {
          const h = { 'Content-Type': 'application/json' }, tk = localStorage.getItem('token');
          if (tk) h.Authorization = 'Bearer ' + tk;
          let r;
          try { r = await fetch(API + caminho, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); }
          catch (e) { throw new Error('Não foi possível falar com o servidor. Verifique sua conexão.'); }
          let d = {};
          try { d = await r.json(); } catch (e) { /* resposta sem corpo */ }
          if (!r.ok) throw Object.assign(new Error(d.erro || d.message || 'Algo deu errado. Tente de novo.'), { status: r.status });
          return d;
        }
        const exigeLogin = () => { if (logado()) return true; toast('Entre na sua conta para fazer isso.'); return false; };
      
        function vazio(box, msg, link) {
          const v = el('div', 'bb-vazio'), i = el('img');
          i.src = '../img/notinha-part.png'; i.alt = 'Notinha';
          v.append(i, el('p', '', msg));
          if (link) { const a = el('a', 'bb-btn primario', link[0]); a.href = link[1]; v.appendChild(a); }
          box.appendChild(v);
        }
        const erroNa = (box, er) => { box.textContent = ''; vazio(box, er.message); };
      
        // ---------- aparência por instrumento ----------
        function grupo(inst) {
          const t = String(inst || '').toLowerCase();
          if (/voice|vocal|choir|coro|soprano|tenor|canto|sing/.test(t)) return 'voz';
          if (/piano|keyboard|teclado|organ|órg|harpsichord|cravo/.test(t)) return 'teclas';
          if (/flute|flauta|oboe|clarinet|bassoon|horn|trumpet|trombone|recorder|sopro/.test(t)) return 'sopro';
          if (/guitar|guitarra|viol|lute|alaúde|harp|cello|strings|cordas|quartet|quarteto/.test(t)) return 'cordas';
          return 'outros';
        }
        const ICONE_GRUPO = { teclas: 'ph-piano-keys', cordas: 'ph-guitar', voz: 'ph-microphone-stage', sopro: 'ph-music-notes-simple', outros: 'ph-music-notes' };
      
        function formatosDe(m) {
          const f = [];
          if (urlSegura(m.urlPdf)) f.push('PDF');
          if (urlSegura(m.urlMidi)) f.push('MIDI');
          if (urlSegura(m.urlMusicxml)) f.push('MusicXML');
          return f;
        }
      
        // ---------- estado ----------
        let ticket = 0, visao = '', params = new URLSearchParams(''), filtrosCache = null, osmdAtual = null, espera;
        const campoQ = $('#bbQ');
      
        function ver(id, nav) {
          visao = id;
          if (osmdAtual) { try { osmdAtual.clear(); } catch (e) { /* já limpo */ } osmdAtual = null; }
          document.title = 'Biblioteca Musical – NoteWave';
          ['home', 'explorar', 'material', 'favoritos', 'historico'].forEach(v => { $('#v-' + v).hidden = v !== id; });
          document.querySelectorAll('[data-nav]').forEach(b => {
            const ativo = b.dataset.nav === (nav || id);
            b.classList.toggle('ativo', ativo);
            if (ativo) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
          });
        }
      
        function ir(h, trocar) {
          if (trocar) { history.replaceState(null, '', h); rota(); }
          else if (location.hash === h) rota();
          else location.hash = h;
        }
      
        const hashExplorar = mudar => {
          const p = new URLSearchParams(visao === 'explorar' ? params : '');
          Object.entries(mudar).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
          const q = p.toString();
          return '#/explorar' + (q ? '?' + q : '');
        };
      
        async function carregarFiltros() {
          if (filtrosCache) return filtrosCache;
          try { filtrosCache = await api('/filtros'); return filtrosCache; }
          catch (e) { return { instrumentos: [], estilos: [], compositores: [], fontes: [] }; }
        }
      
        // ---------- cards ----------
        function favBtn(m, cartao, opc) {
          const b = el('button', 'bb-fav' + (m.favorito ? ' ativo' : ''));
          b.type = 'button';
          b.setAttribute('aria-label', 'Favoritar ' + m.titulo);
          b.setAttribute('aria-pressed', String(!!m.favorito));
          const desenhar = () => {
            b.classList.toggle('ativo', !!m.favorito);
            b.setAttribute('aria-pressed', String(!!m.favorito));
            b.textContent = '';
            b.appendChild(icone((m.favorito ? 'ph-fill' : 'ph') + ' ph-bookmark-simple'));
          };
          desenhar();
          b.onclick = async e => {
            e.preventDefault(); e.stopPropagation();
            if (!exigeLogin()) return;
            try {
              const r = await api('/materiais/' + m.id + '/favorito', { method: 'PUT' });
              m.favorito = r.favorito; desenhar();
              toast(m.favorito ? 'Salvo nos favoritos.' : 'Removido dos favoritos.');
              if (opc && opc.aoFavoritar) opc.aoFavoritar(m, cartao);
            } catch (er) { toast(er.message); }
          };
          return b;
        }
      
        function card(m, opc) {
          const c = el('article', 'bb-card');
          const g = grupo(m.instrumento);
          const capa = el('div', 'bb-capa');
          capa.dataset.grupo = g;
          capa.appendChild(icone(ICONE_GRUPO[g]));
          const previa = urlSegura(m.urlPrevia);
          if (previa) {
            const im = el('img', 'bb-previa');
            im.alt = 'Prévia da partitura ' + m.titulo; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer';
            im.onload = () => capa.classList.add('com-previa');
            im.onerror = () => im.remove();
            im.src = previa; capa.appendChild(im);
          }
          if (m.estudado) {
            const s = el('span', 'bb-selo');
            s.append(icone('ph-check-circle'), document.createTextNode('Estudado'));
            capa.appendChild(s);
          }
      
          const corpo = el('div', 'bb-corpo'), h = el('h3'), a = el('a', 'bb-card-link', m.titulo);
          a.href = '#/material/' + m.id;
          h.appendChild(a);
          corpo.append(h, el('p', 'bb-autor', m.compositor || 'Compositor não informado'));
      
          const tags = el('div', 'bb-tags');
          if (m.instrumento) {
            const t = el('span', 'bb-tag', instrCurto(m.instrumento));
            t.title = instrPt(m.instrumento);
            tags.appendChild(t);
          }
          if (m.estilo) tags.appendChild(el('span', 'bb-tag', estiloPt(m.estilo)));
          if (m.dificuldade) tags.appendChild(el('span', 'bb-tag dif-' + m.dificuldade, DIFICULDADES[m.dificuldade] || m.dificuldade));
          if (tags.children.length) corpo.appendChild(tags);
      
          const rod = el('div', 'bb-rodape');
          rod.appendChild(el('span', 'bb-origem', FONTES[m.fonte] || m.fonte));
          const fm = formatosDe(m);
          if (fm.length) rod.appendChild(el('span', '', fm.join(', ')));
          if (m.ultimoAcesso) rod.appendChild(el('span', '', 'Aberta em ' + dataBR(m.ultimoAcesso)));
          corpo.appendChild(rod);
      
          c.append(capa, corpo, favBtn(m, c, opc));
          return c;
        }
      
        // ---------- lista com "carregar mais" ----------
        async function montarLista(meu, cfg) {
          let pagina = 1, total = 0;
          const texto = n => n + ' ' + (n === 1 ? cfg.rotulo[0] : cfg.rotulo[1]);
          const opc = {
            aoFavoritar: (m, cartao) => {
              if (!cfg.removeAoDesfavoritar || m.favorito) return;
              cartao.remove(); total--;
              cfg.contagem.textContent = total > 0 ? texto(total) : '';
              if (!cfg.box.children.length) { cfg.botao.hidden = true; cfg.vazio(); }
            }
          };
          cfg.box.textContent = ''; cfg.botao.hidden = true; cfg.contagem.textContent = 'Carregando…';
      
          async function carregar() {
            cfg.botao.disabled = true;
            const qs = new URLSearchParams(cfg.qs);
            qs.set('pagina', pagina); qs.set('limite', cfg.limite || POR_PAGINA);
            try {
              const r = await api(cfg.caminho + '?' + qs);
              if (meu !== ticket) return;
              total = r.total;
              r.itens.forEach(m => cfg.box.appendChild(card(m, opc)));
              if (!total) { cfg.contagem.textContent = ''; cfg.vazio(); }
              else cfg.contagem.textContent = texto(total);
              cfg.botao.hidden = !r.temMais;
              pagina++;
            } catch (er) {
              if (meu !== ticket) return;
              if (pagina === 1) { cfg.contagem.textContent = ''; erroNa(cfg.box, er); } else toast(er.message);
            }
            cfg.botao.disabled = false;
          }
          cfg.botao.onclick = carregar;
          await carregar();
        }
      
        // ---------- VITRINE (números + faixa de partituras) ----------
        // Transforma o bloco de boas-vindas que já existe no HTML: nada muda no .html.
        function montarHero() {
          const caixa = $('#v-home .bb-boasvindas');
          if (!caixa) return null;
          if (caixa.dataset.pronto) return caixa;
          caixa.dataset.pronto = '1';
          caixa.classList.add('bb-hero');
          const topo = el('div', 'bb-hero-topo');
          while (caixa.firstChild) topo.appendChild(caixa.firstChild);
      
          // Notinha dentro de uma boia
          const img = topo.querySelector('img');
          if (img) { const boia = el('span', 'bb-boia'); img.replaceWith(boia); boia.appendChild(img); }
      
          // botão principal: leva direto ao catálogo
          const texto = topo.querySelector('div');
          if (texto) {
            const cta = el('a', 'bb-btn bb-cta');
            cta.href = '#/explorar';
            cta.append(icone('ph-compass'), document.createTextNode('Explorar partituras'), icone('ph-arrow-right'));
            texto.appendChild(cta);
          }
      
          const numeros = el('ul', 'bb-numeros'), faixa = el('div', 'bb-faixa');
          numeros.setAttribute('aria-label', 'Números da biblioteca');
          numeros.hidden = true; faixa.hidden = true;
      
          // cenário: ondas, areia e notas (só decoração, atrás do conteúdo)
          const mar = el('div', 'bb-mar'), notas = el('div', 'bb-notas');
          mar.setAttribute('aria-hidden', 'true'); notas.setAttribute('aria-hidden', 'true');
          ['bb-onda1', 'bb-onda2', 'bb-onda3', 'bb-areia'].forEach(c => mar.appendChild(el('span', c)));
          ['♪', '♫', '♩', '♬', '♪'].forEach(n => notas.appendChild(el('span', '', n)));
      
          const lua = el('span', 'bb-lua');
          lua.setAttribute('aria-hidden', 'true');
          caixa.append(mar, notas, lua, topo, numeros, faixa);
          return caixa;
        }
      
        function contar(alvoEl, alvo, mais) {
          const fmt = n => n.toLocaleString('pt-BR') + (mais ? '+' : '');
          if (semMovimento()) { alvoEl.textContent = fmt(alvo); return; }
          const t0 = performance.now(), dur = 1000;
          const passo = t => {
            const p = Math.min(1, (t - t0) / dur);
            alvoEl.textContent = (p < 1 ? Math.round(alvo * (1 - Math.pow(1 - p, 3))).toLocaleString('pt-BR') : fmt(alvo));
            if (p < 1) requestAnimationFrame(passo);
          };
          requestAnimationFrame(passo);
        }
      
        function criarFila(itens) {
          let base = itens.slice();
          while (base.length < 10) base = base.concat(itens);   // garante que a faixa sempre preenche a largura
          const fila = el('div', 'bb-fila');
          fila.style.setProperty('--dur', Math.max(60, base.length * 7) + 's');
          [...base, ...base].forEach((m, i) => {
            const a = el('a', 'bb-folha');
            a.href = '#/material/' + m.id;
            if (i >= base.length) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
            a.setAttribute('aria-label', m.titulo + (m.compositor ? ' – ' + m.compositor : ''));
            const papel = el('span', 'bb-papel'), im = el('img');
            im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.draggable = false;
            im.onerror = () => im.remove();
            im.src = urlSegura(m.urlPrevia);
            papel.appendChild(im);
            const leg = el('span', 'bb-legenda');
            leg.append(el('b', '', m.titulo), document.createTextNode(m.compositor ? ' · ' + m.compositor : ''));
            a.append(papel, leg);
            fila.appendChild(a);
          });
          return fila;
        }
      
        function preencherFaixa(faixa, itens) {
          faixa.textContent = '';
          const com = itens.filter(m => urlSegura(m.urlPrevia));
          if (com.length < 3) { faixa.hidden = true; return; }
          faixa.hidden = false;
          faixa.appendChild(criarFila(com));
        }
      
        function preencherHero(caixa, f, rec, vit) {
          const nums = caixa.querySelector('.bb-numeros'), faixa = caixa.querySelector('.bb-faixa');
          nums.textContent = '';
          const total = rec && !(rec instanceof Error) ? rec.total : 0;
          const nInstr = new Set((f.instrumentos || []).map(instrPt)).size;
          const nComp = (f.compositores || []).length;
          const dados = [
            [total, 'partituras', false],
            [nComp, 'compositores', nComp >= 600],
            [nInstr, 'instrumentos', false]
          ].filter(d => d[0] > 0);
          nums.hidden = !dados.length;
          dados.forEach(([n, rotulo, mais]) => {
            const li = el('li'), s = el('strong', '0');
            li.append(s, el('span', '', rotulo));
            nums.appendChild(li);
            contar(s, n, mais);
          });
          // a faixa mostra peças diferentes das que aparecem em "Adicionados recentemente"
          const todas = vit && Array.isArray(vit.itens) ? vit.itens : [];
          const jaNaTela = new Set(rec && rec.itens ? rec.itens.map(m => m.id) : []);
          let lista = todas.filter(m => !jaNaTela.has(m.id));
          if (lista.length < 8) lista = todas;
          if (lista.length) preencherFaixa(faixa, lista); else faixa.hidden = true;
        }
      
        // ---------- INÍCIO ----------
        async function home() {
          ver('home'); const meu = ++ticket; campoQ.value = '';
          const hero = montarHero();
          const chips = $('#bbInstrumentos'), comecar = $('#bbComecar'), recentes = $('#bbRecentes');
          chips.textContent = ''; comecar.textContent = ''; recentes.textContent = '';
          $('#bbSecInstrumentos').hidden = true; $('#bbSecComecar').hidden = true;
          recentes.appendChild(el('p', 'bb-carregando', 'Carregando…'));
      
          const [f, ini, rec, vit] = await Promise.all([
            carregarFiltros(),
            api('/materiais?dificuldade=iniciante&limite=6').catch(() => null),
            api('/materiais?ordem=recentes&limite=6').catch(er => er),
            api('/materiais?formato=pdf&limite=30').catch(() => null)
          ]);
          if (meu !== ticket) return;
      
          if (hero) preencherHero(hero, f, rec, vit);
      
          if (f.instrumentos.length) {
            const PREF = ['Piano', 'Violão/guitarra', 'Violino', 'Voz', 'Flauta', 'Violoncelo', 'Órgão', 'Cravo', 'Alaúde', 'Clarinete', 'Trompete', 'Oboé', 'Fagote', 'Trompa'];
            const vistos = new Set(), lista = [];
            f.instrumentos.forEach(n => { const k = instrPt(n); if (!vistos.has(k)) { vistos.add(k); lista.push([k, n]); } });
            const pos = k => { const i = PREF.indexOf(k); return i < 0 ? 99 : i; };
            lista.sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0], 'pt-BR'));
            lista.slice(0, 10).forEach(([rotulo, nome]) => {
              const b = el('button', 'bb-chip'); b.type = 'button';
              b.append(icone('ph ' + ICONE_GRUPO[grupo(nome)]), document.createTextNode(rotulo));
              b.onclick = () => ir('#/explorar?instrumento=' + encodeURIComponent(nome));
              chips.appendChild(b);
            });
            if (lista.length > 10) {
              const b = el('button', 'bb-chip'); b.type = 'button';
              b.append(icone('ph ph-squares-four'), document.createTextNode('Ver todos (' + lista.length + ')'));
              b.onclick = () => ir('#/explorar');
              chips.appendChild(b);
            }
            $('#bbSecInstrumentos').hidden = false;
          }
          if (ini && ini.itens && ini.itens.length) {
            ini.itens.forEach(m => comecar.appendChild(card(m)));
            $('#bbSecComecar').hidden = false;
          }
          recentes.textContent = '';
          if (rec instanceof Error) erroNa(recentes, rec);
          else if (!rec.itens.length) vazio(recentes, 'O catálogo ainda está vazio. Em breve teremos as primeiras partituras por aqui.');
          else rec.itens.forEach(m => recentes.appendChild(card(m)));
        }
      
        // ---------- EXPLORAR ----------
        function preencher(sel, valores, atual, rotulo) {
          while (sel.options.length > 1) sel.remove(1);
          const lista = valores.slice();
          if (atual && !lista.includes(atual)) lista.push(atual);
          lista.forEach(v => { const o = el('option', '', rotulo ? rotulo(v) : v); o.value = v; sel.appendChild(o); });
          sel.value = atual || '';
        }
      
        async function explorar() {
          ver('explorar'); const meu = ++ticket;
          const q = (params.get('q') || '').trim();
          if (campoQ.value.trim() !== q) campoQ.value = q;
          $('#bbTituloExp').textContent = q ? 'Resultados para “' + q + '”' : 'Explorar';
      
          const f = await carregarFiltros();
          if (meu !== ticket) return;
          preencher($(CAMPOS.instrumento), f.instrumentos, params.get('instrumento'), instrPt);
          preencher($(CAMPOS.estilo), f.estilos, params.get('estilo'), estiloPt);
          preencher($(CAMPOS.compositor), f.compositores, params.get('compositor'));
          preencher($(CAMPOS.fonte), f.fontes, params.get('fonte'), v => FONTES[v] || v);
          $(CAMPOS.dificuldade).value = params.get('dificuldade') || '';
          $(CAMPOS.formato).value = params.get('formato') || '';
          $(CAMPOS.ordem).value = params.get('ordem') || 'recentes';
      
          const temFiltro = ['q', 'instrumento', 'estilo', 'compositor', 'dificuldade', 'formato', 'fonte'].some(k => params.get(k)) ||
            (params.get('ordem') && params.get('ordem') !== 'recentes');
          $('#fLimpar').hidden = !temFiltro;
      
          montarLista(meu, {
            box: $('#bbResultados'), contagem: $('#bbContagem'), botao: $('#bbMaisExp'),
            caminho: '/materiais', qs: params, rotulo: ['material encontrado', 'materiais encontrados'],
            vazio: () => vazio($('#bbResultados'), 'Não encontrei nada com esses filtros. Que tal tentar outra palavra ou tirar algum filtro?')
          });
        }
      
        // ---------- FAVORITOS ----------
        async function favoritos() {
          ver('favoritos'); const meu = ++ticket, box = $('#bbFavLista');
          box.textContent = ''; $('#bbMaisFav').hidden = true;
          if (!logado()) { $('#bbFavContagem').textContent = ''; vazio(box, 'Entre na sua conta para salvar e ver seus favoritos.', ['Entrar', 'login.html']); return; }
          montarLista(meu, {
            box, contagem: $('#bbFavContagem'), botao: $('#bbMaisFav'), caminho: '/favoritos', qs: '',
            rotulo: ['material salvo', 'materiais salvos'], removeAoDesfavoritar: true,
            vazio: () => vazio(box, 'Você ainda não salvou nenhum material. Toque no marcador de qualquer card para guardar aqui.', ['Explorar a biblioteca', '#/explorar'])
          });
        }
      
        // ---------- HISTÓRICO ----------
        async function historico() {
          ver('historico'); const meu = ++ticket, box = $('#bbHistLista');
          box.textContent = ''; $('#bbMaisHist').hidden = true;
          const soEstudados = params.get('estudado') === '1';
          document.querySelectorAll('#bbHistFiltro .bb-chip').forEach(b => b.classList.toggle('ativo', (b.dataset.estudado === '1') === soEstudados));
          if (!logado()) { $('#bbHistContagem').textContent = ''; vazio(box, 'Entre na sua conta para acompanhar o que você já abriu e estudou.', ['Entrar', 'login.html']); return; }
          montarLista(meu, {
            box, contagem: $('#bbHistContagem'), botao: $('#bbMaisHist'), caminho: '/historico',
            qs: soEstudados ? { estudado: '1' } : '', rotulo: ['material', 'materiais'],
            vazio: () => vazio(box, soEstudados ? 'Você ainda não marcou nenhum material como estudado.' : 'Você ainda não abriu nenhum material.', ['Explorar a biblioteca', '#/explorar'])
          });
        }
      
        // ---------- VISUALIZADOR ----------
        let osmdPromessa = null;
        const carregarOsmd = () => osmdPromessa || (osmdPromessa = new Promise((ok, no) => {
          if (window.opensheetmusicdisplay) return ok();
          const s = document.createElement('script');
          s.src = OSMD_URL; s.onload = ok;
          s.onerror = () => { osmdPromessa = null; no(new Error('Não foi possível carregar o visualizador.')); };
          document.head.appendChild(s);
        }));
      
        function botaoIcone(rotulo, nomeIcone) {
          const b = el('button', 'bb-btn'); b.type = 'button';
          b.setAttribute('aria-label', rotulo); b.title = rotulo; b.appendChild(icone(nomeIcone));
          return b;
        }
      
        function visorPdf(caixa, pdf) {
          const w = el('div', 'bb-pdf'), f = el('iframe');
          f.src = pdf; f.title = 'Partitura em PDF'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer';
          const movel = el('p', 'bb-aviso bb-so-celular');
          const link = el('a', '', 'Abrir o PDF em outra aba');
          link.href = pdf; link.target = '_blank'; link.rel = 'noopener noreferrer';
          movel.append(document.createTextNode('No celular, leia a partitura no próprio leitor de PDF. '), link);
          w.append(f, movel);
          caixa.append(w, el('p', 'bb-dica', 'Se a partitura não aparecer acima, use o botão “Abrir PDF”.'));
        }
      
        async function visorOsmd(caixa, xml, pdf) {
          const barra = el('div', 'bb-visor-barra'), area = el('div', 'bb-osmd');
          area.tabIndex = 0; area.setAttribute('role', 'region'); area.setAttribute('aria-label', 'Partitura em notação musical');
          const menos = botaoIcone('Diminuir zoom', 'ph-minus'), mais = botaoIcone('Aumentar zoom', 'ph-plus');
          const info = el('span', '', 'Carregando partitura…');
          barra.append(menos, mais, info); caixa.append(barra, area);
          let zoom = window.innerWidth < 700 ? 0.6 : 0.9;
          try {
            await carregarOsmd();
            const o = new window.opensheetmusicdisplay.OpenSheetMusicDisplay(area, { autoResize: true, backend: 'svg', drawTitle: true });
            osmdAtual = o;
            await o.load(xml);
            o.zoom = zoom; o.render();
            const mostrar = () => { info.textContent = 'Zoom ' + Math.round(zoom * 100) + '%'; };
            const ajustar = d => { zoom = Math.min(2, Math.max(0.3, +(zoom + d).toFixed(2))); o.zoom = zoom; o.render(); mostrar(); };
            menos.onclick = () => ajustar(-0.1); mais.onclick = () => ajustar(0.1);
            mostrar();
          } catch (e) {
            console.error('OSMD:', e);
            caixa.textContent = ''; caixa.appendChild(el('h2', '', 'Partitura'));
            caixa.appendChild(el('p', 'bb-aviso', 'Não foi possível mostrar a notação deste arquivo.' + (pdf ? ' Veja o PDF abaixo.' : '')));
            if (pdf) visorPdf(caixa, pdf);
          }
        }
      
        function blocoVisor(m) {
          const caixa = el('section', 'bb-bloco');
          caixa.setAttribute('aria-label', 'Partitura');
          const xml = urlSegura(m.urlMusicxml), pdf = urlSegura(m.urlPdf), fonte = urlSegura(m.urlFonte);
          caixa.appendChild(el('h2', '', 'Partitura'));
          if (!m.podeBaixar) {
            caixa.appendChild(el('p', 'bb-aviso', 'A licença registrada para esta peça não autoriza mostrar o arquivo aqui. Consulte a fonte original para ver as condições de uso.'));
          } else if (!xml && !pdf) {
            const p = el('p', 'bb-aviso', 'Esta peça não tem arquivo para abrir aqui.');
            if (fonte) {
              const a = el('a', '', 'Ver na fonte original');
              a.href = fonte; a.target = '_blank'; a.rel = 'noopener noreferrer';
              p.append(document.createTextNode(' '), a);
            }
            caixa.appendChild(p);
          } else if (xml) visorOsmd(caixa, xml, pdf);
          else visorPdf(caixa, pdf);
          return caixa;
        }
      
        // ---------- MATERIAL ----------
        function linhaInfo(dl, rotulo, valor) {
          if (!valor) return;
          const dt = el('dt', '', rotulo), dd = el('dd');
          if (valor instanceof Node) dd.appendChild(valor); else dd.textContent = valor;
          dl.append(dt, dd);
        }
        function linkExterno(rotulo, url, classe, nomeIcone) {
          const a = el('a', classe || '', rotulo);
          a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          if (nomeIcone) a.prepend(icone(nomeIcone));
          return a;
        }
      
        async function material(id) {
          ver('material'); const meu = ++ticket, raiz = $('#bbMaterial');
          raiz.textContent = '';
          if (!id) { vazio(raiz, 'Material não encontrado.', ['Voltar à biblioteca', '#/explorar']); return; }
          let m;
          try { m = await api('/materiais/' + id); }
          catch (er) {
            if (meu !== ticket) return;
            vazio(raiz, er.status === 404 ? 'Material não encontrado.' : er.message, ['Voltar à biblioteca', '#/explorar']);
            return;
          }
          if (meu !== ticket) return;
          document.title = m.titulo + ' – Biblioteca NoteWave';
          if (logado()) api('/materiais/' + m.id + '/acesso', { method: 'POST' }).catch(() => { /* histórico é opcional */ });
      
          const voltar = el('a', 'bb-voltar', 'Voltar à biblioteca');
          voltar.href = '#/explorar'; voltar.prepend(icone('ph-arrow-left'));
      
          const cab = el('header'), tags = el('div', 'bb-tags');
          tags.appendChild(el('span', 'bb-tag', FONTES[m.fonte] || m.fonte));
          if (m.dificuldade) tags.appendChild(el('span', 'bb-tag dif-' + m.dificuldade, DIFICULDADES[m.dificuldade] || m.dificuldade));
          cab.append(tags, el('h1', '', m.titulo), el('p', 'bb-autor', m.compositor || 'Compositor não informado'));
      
          // ações: só aparecem botões para arquivos que existem e que a licença permite abrir
          const botoes = el('div', 'bb-botoes');
          const bFav = el('button', 'bb-btn'); bFav.type = 'button';
          const desenharFav = () => {
            bFav.classList.toggle('ativo', !!m.favorito); bFav.setAttribute('aria-pressed', String(!!m.favorito));
            bFav.textContent = ''; bFav.append(icone((m.favorito ? 'ph-fill' : 'ph') + ' ph-bookmark-simple'), document.createTextNode(m.favorito ? 'Salvo nos favoritos' : 'Favoritar'));
          };
          desenharFav();
          bFav.onclick = async () => {
            if (!exigeLogin()) return;
            try { m.favorito = (await api('/materiais/' + m.id + '/favorito', { method: 'PUT' })).favorito; desenharFav(); }
            catch (er) { toast(er.message); }
          };
          const bEst = el('button', 'bb-btn'); bEst.type = 'button';
          const desenharEst = () => {
            bEst.classList.toggle('ativo', !!m.estudado); bEst.setAttribute('aria-pressed', String(!!m.estudado));
            bEst.textContent = ''; bEst.append(icone(m.estudado ? 'ph-fill ph-check-circle' : 'ph ph-check-circle'), document.createTextNode(m.estudado ? 'Estudado' : 'Marcar como estudado'));
          };
          desenharEst();
          bEst.onclick = async () => {
            if (!exigeLogin()) return;
            try { m.estudado = (await api('/materiais/' + m.id + '/estudado', { method: 'PUT' })).estudado; desenharEst(); toast(m.estudado ? 'Marcado como estudado.' : 'Desmarcado.'); }
            catch (er) { toast(er.message); }
          };
          botoes.append(bFav, bEst);
          if (m.podeBaixar) {
            if (urlSegura(m.urlPdf)) botoes.appendChild(linkExterno('Abrir PDF', urlSegura(m.urlPdf), 'bb-btn primario', 'ph-file-pdf'));
            if (urlSegura(m.urlMidi)) botoes.appendChild(linkExterno('Ouvir ou baixar MIDI', urlSegura(m.urlMidi), 'bb-btn', 'ph-music-note'));
            if (urlSegura(m.urlMusicxml)) botoes.appendChild(linkExterno('Abrir MusicXML', urlSegura(m.urlMusicxml), 'bb-btn', 'ph-file-code'));
          }
          if (urlSegura(m.urlFonte)) botoes.appendChild(linkExterno('Ver na fonte original', urlSegura(m.urlFonte), 'bb-btn', 'ph-arrow-square-out'));
      
          // informações
          const info = el('section', 'bb-bloco'), dl = el('dl', 'bb-info');
          info.appendChild(el('h2', '', 'Sobre esta peça'));
          linhaInfo(dl, 'Instrumento', instrPt(m.instrumento));
          linhaInfo(dl, 'Estilo ou período', estiloPt(m.estilo));
          linhaInfo(dl, 'Dificuldade', m.dificuldade ? (DIFICULDADES[m.dificuldade] || m.dificuldade) : 'Não classificada');
          linhaInfo(dl, 'Origem', urlSegura(m.urlFonte) ? linkExterno(FONTES[m.fonte] || m.fonte, urlSegura(m.urlFonte)) : (FONTES[m.fonte] || m.fonte));
          linhaInfo(dl, 'Licença', m.licenca);
          linhaInfo(dl, 'Créditos', m.atribuicao);
          linhaInfo(dl, 'Formatos disponíveis', formatosDe(m).join(', ') || 'Nenhum arquivo');
          info.appendChild(dl);
          if (m.descricao) info.appendChild(el('p', 'bb-descricao', m.descricao));
      
          raiz.append(voltar, cab, botoes, blocoVisor(m), info);
      
          // compositor (Open Opus): informação sobre a pessoa, nunca sobre a partitura
          if (m.compositor) {
            api('/compositores/' + encodeURIComponent(m.compositor.replace(/[\/\\]/g, ' '))).then(d => {
              if (meu !== ticket || !d.encontrado) return;
              const b = el('section', 'bb-bloco bb-compositor');
              b.appendChild(el('h2', '', 'Sobre o compositor'));
              const strong = el('p'); strong.appendChild(el('strong', '', d.nome));
              b.appendChild(strong);
              const partes = [];
              if (d.epoca) partes.push('Período: ' + d.epoca);
              if (d.nascimento) partes.push('Nasceu em ' + d.nascimento + (d.morte ? ' e morreu em ' + d.morte : ''));
              if (partes.length) b.appendChild(el('p', '', partes.join('. ') + '.'));
              b.appendChild(el('p', 'bb-credito', 'Informações do Open Opus sobre o compositor (não sobre a partitura).'));
              raiz.appendChild(b);
            }).catch(() => { /* sem o card, a página continua completa */ });
          }
        }
      
        // ---------- ROTAS ----------
        let ultima = '';
        function rota() {
          const [cam, qs] = (location.hash || '#/').slice(1).split('?'), p = cam.split('/'), v = p[1] || '';
          params = new URLSearchParams(qs || '');
          if (v === 'explorar') explorar();
          else if (v === 'material') material(parseInt(p[2], 10));
          else if (v === 'favoritos') favoritos();
          else if (v === 'historico') historico();
          else home();
          const chave = v + '/' + (p[2] || '');
          if (chave !== ultima) {
            ultima = chave;
            const m = $('.main-content'); if (m) m.scrollTop = 0;
            window.scrollTo(0, 0);
          }
        }
      
        // ---------- EVENTOS (registrados uma vez) ----------
        const buscar = () => ir(hashExplorar({ q: campoQ.value.trim() }), visao === 'explorar');
        $('#bbBusca').addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); buscar(); });
        campoQ.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(buscar, 350); });
      
        Object.entries(CAMPOS).forEach(([nome, seletor]) => {
          $(seletor).addEventListener('change', e => {
            const v = e.target.value;
            ir(hashExplorar({ [nome]: nome === 'ordem' && v === 'recentes' ? '' : v }), true);
          });
        });
        $('#fLimpar').addEventListener('click', () => { campoQ.value = ''; ir('#/explorar', true); });
      
        document.querySelectorAll('#bbHistFiltro .bb-chip').forEach(b => {
          b.addEventListener('click', () => ir('#/historico' + (b.dataset.estudado === '1' ? '?estudado=1' : ''), true));
        });
      
        window.addEventListener('hashchange', rota);
        rota();
      })();