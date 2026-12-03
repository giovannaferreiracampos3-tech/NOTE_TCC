/* NoteWave – Stories (visualizador + faixa de stories). Usado no perfil e no Journal. */
(function () {
    const ls = window.localStorage;
    const API_BASE = window.NW_API_BASE
      || (window.NW_API_PROGRESSO ? window.NW_API_PROGRESSO.replace(/\/progresso\/?$/, '') : '')
      || 'https://note-tcc-backend.vercel.app/api';
    const HOST = API_BASE.replace(/\/api\/?$/, '');
    const fotoUrl = p => !p ? '../img/nota.png' : /^https?:|^data:|^blob:/.test(p) ? p : HOST + p;
    const token = () => ls.getItem('token');
    const authHeaders = () => ({ Authorization: 'Bearer ' + token() });

           // Perfil completo (bio, seguidores, seguindo...). Sem ?u= abre o meu; com ?u=ID abre o de outra pessoa.
    const PERFIL_URL = window.NW_PERFIL_URL || 'perfil-completo.html';
    const urlPerfil = grupo => grupo.meu
      ? PERFIL_URL                                              // meu perfil completo
      : PERFIL_URL + '?u=' + encodeURIComponent(grupo.idUsuario); // perfil completo de outra pessoa

      // ---------- "já vi": guarda no navegador os ids dos stories vistos ----------
  const CHAVE_VISTOS = 'noteWave_storiesVistos';
  function lerVistos() {
    try { const v = JSON.parse(ls.getItem(CHAVE_VISTOS)); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function marcarVisto(id) {
    const v = lerVistos();
    if (v.includes(id)) return;
    v.push(id);
    try { ls.setItem(CHAVE_VISTOS, JSON.stringify(v.slice(-300))); } catch (e) {}
    window.dispatchEvent(new CustomEvent('nw-story-visto'));
  }
  function todosVistos(stories) {
    const v = new Set(lerVistos());
    return stories.length > 0 && stories.every(s => v.has(s.id));
  }
  
    const MED = {
      medalha_clave_sol: { titulo: 'Clave de Sol', svg: '<path fill="currentColor" d="M54.5,9 C50.1,9 46.2,16.5 45.1,25.4 C38.3,29.8 33.2,36.5 33.2,46.1 C33.2,58.3 42.1,65.2 50.5,65.2 C59.2,65.2 65.5,58.1 65.5,48.5 C65.5,41.3 61.2,35.4 55.3,32.3 C53.2,23.1 55.4,12.5 58.1,9.8 C56.8,9.2 55.7,9 54.5,9 Z M51.5,59.5 C46.2,59.5 40.8,55.1 40.8,47.2 C40.8,40.5 45.1,34.9 51.2,32.8 C53.2,41.2 57.1,51.8 59.2,56.8 C57.2,58.7 54.5,59.5 51.5,59.5 Z M53.5,67 C48.5,67 44,70.5 44,75.5 C44,80.5 48.5,84.5 53.5,84.5 C58.5,84.5 62.5,80.5 62.5,75.5 C62.5,70.5 58.5,67 53.5,67 Z"/>' },
      medalha_clave_fa: { titulo: 'Clave de Fá', svg: '<path fill="currentColor" d="M35,25 C45,20 62,24 62,42 C62,56 50,66 42,75 L36,75 C44,65 54,55 54,43 C54,34 43,30 36,33 L35,25 Z M70,33 A 4 4 0 1 1 70,32.9 Z M70,47 A 4 4 0 1 1 70,46.9 Z"/>' },
      medalha_recife: { titulo: 'Mestre do Recife', svg: '<path fill="currentColor" d="M50,10 L61,37 L90,40 L68,60 L75,89 L50,74 L25,89 L32,60 L10,40 L39,37 Z"/>' }
    };
  
    // Só monta HTML a partir de dados fixos e números: nada digitado pelo usuário entra aqui
    const NOMES_MISSAO = {
        'partidas-facil': 'Desafio: Partidas',
        'moedas-facil': 'Desafio: Moedas',
        'acertos-facil': 'Desafio: Acertos',
        'acertos-medio': 'Desafio: Acertos',
        'pontos-medio': 'Desafio: Pontos',
        'sequencia-medio': 'Desafio: Sequência',
        'estrelas-medio': 'Desafio: Estrelas',
        'estrelas-dificil': 'Desafio: 3 Estrelas',
        'semErros-dificil': 'Desafio: Sem Erros',
        'sequencia-dificil': 'Desafio: Sequência',
        'partidas-dificil': 'Desafio: Partidas'
      };
  
      // Só monta HTML a partir de dados fixos e números: nada digitado pelo usuário entra aqui
      function cartao(s) {
        const d = s.dados || {};
        if (s.modelo === 'medalha' && MED[d.chave]) {
          const m = MED[d.chave];
          return `<div class="st-card"><div class="st-medalha-ic"><svg viewBox="0 0 100 100">${m.svg}</svg></div>
            <h3>${m.titulo}</h3><p>Medalha conquistada!</p></div>`;
        }
        if (s.modelo === 'sequencia') {
          const n = Number(d.dias) || 1;
          return `<div class="st-card"><div class="st-emoji">🔥</div>
            <h3>${n} ${n === 1 ? 'dia' : 'dias'}</h3><p>de sequência de estudos</p></div>`;
        }
        if (s.modelo === 'licao') {
          const id = Number(d.id) || 1;
          return `<div class="st-card"><div class="st-emoji">🎵</div>
            <h3>Lição ${id}</h3><p>${d.clave === 'fa' ? 'Clave de Fá' : 'Clave de Sol'} concluída!</p></div>`;
        }
        if (s.modelo === 'progresso') {
          const p = Math.max(0, Math.min(100, Number(d.pct) || 0));
          return `<div class="st-card"><div class="st-emoji">📈</div>
            <h3>${p}%</h3><p>do curso concluído</p></div>`;
        }
        if (s.modelo === 'missao') {
          const nome = NOMES_MISSAO[d.id] || 'Desafio do dia';
          return `<div class="st-card"><div class="st-emoji">🎯</div>
            <h3>${nome}</h3><p>Desafio diário concluído!</p></div>`;
        }
        if (s.modelo === 'marco') {
          const n = Number(d.n) || 1;
          return `<div class="st-card"><div class="st-emoji">🏆</div>
            <h3>${n} ${n === 1 ? 'missão' : 'missões'}</h3><p>musicais concluídas</p></div>`;
        }
        return '';
      }
  
    function haQuanto(iso) {
      const min = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
      return min < 60 ? `há ${min} min` : `há ${Math.round(min / 60)} h`;
    }
  
    // grupos: [{ idUsuario, autor, autorFoto, meu, stories: [...] }]
    function abrir(grupos, inicio, opts) {
      opts = opts || {};
      if (!grupos || !grupos.length) return;
      let g = inicio || 0, s = 0, segurou = false, tHold = 0;
  
      const ov = document.createElement('div');
      ov.className = 'st-overlay';
      ov.innerHTML = `
        <div class="st-view" role="dialog" aria-modal="true" aria-label="NoteMoment">
          <div class="st-bars"></div>
          <div class="st-head">
            <img class="st-av" alt="">
            <div class="st-info"><strong></strong><small></small></div>
            <button type="button" class="st-x" aria-label="Fechar">✕</button>
          </div>
          <div class="st-body"></div>
          <button type="button" class="st-zona st-esq" aria-label="Anterior"></button>
          <button type="button" class="st-zona st-dir" aria-label="Próximo"></button>
          <div class="st-foot"></div>
        </div>`;
      document.body.appendChild(ov);
      document.body.style.overflow = 'hidden';
  
      const view = ov.querySelector('.st-view');
      const barras = ov.querySelector('.st-bars');
      const body = ov.querySelector('.st-body');
      const foot = ov.querySelector('.st-foot');
  
      function fechar() {
        document.removeEventListener('keydown', teclas);
        document.body.style.overflow = '';
        ov.remove();
      }
      function mostra() {
        const grupo = grupos[g], story = grupo.stories[s];
        marcarVisto(story.id);
        barras.innerHTML = '';
        grupo.stories.forEach((_, i) => {
          const b = document.createElement('div');
          b.className = 'st-b' + (i < s ? ' feito' : i === s ? ' atual' : '');
          b.innerHTML = '<i></i>';
          if (i === s) b.querySelector('i').addEventListener('animationend', proximo);
          barras.appendChild(b);
        });
        ov.querySelector('.st-av').src = fotoUrl(grupo.autorFoto);
        ov.querySelector('.st-info strong').textContent = grupo.meu ? 'Seu NoteMoment' : grupo.autor;   // textContent: nome nunca vira HTML
        ov.querySelector('.st-info small').textContent = haQuanto(story.criadoEm);
        body.innerHTML = cartao(story);
  
        foot.innerHTML = '';
        if (grupo.meu) {
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'st-del'; del.textContent = 'Apagar NoteMoment';
          del.addEventListener('click', () => apagar(story));
          foot.appendChild(del);
          if (opts.onOpcoes) {
            const op = document.createElement('button');
            op.type = 'button'; op.textContent = 'Opções da foto';
            op.addEventListener('click', () => { fechar(); opts.onOpcoes(); });
            foot.appendChild(op);
          }
        }
      }
      function proximo() {
        if (s < grupos[g].stories.length - 1) s++;
        else if (g < grupos.length - 1) { g++; s = 0; }
        else return fechar();
        mostra();
      }
      function anterior() {
        if (s > 0) s--;
        else if (g > 0) { g--; s = 0; }
        mostra();
      }
      async function apagar(story) {
        if (!confirm('Apagar este NoteMoment?')) return;
        try {
          const r = await fetch(API_BASE + '/stories/' + story.id, { method: 'DELETE', headers: authHeaders() });
          if (!r.ok) throw new Error();
        } catch (e) { alert('Não foi possível apagar o NoteMoment agora.'); return; }
        window.dispatchEvent(new CustomEvent('nw-story'));
        const grupo = grupos[g];
        grupo.stories.splice(s, 1);
        if (!grupo.stories.length) {
          grupos.splice(g, 1);
          if (!grupos.length) return fechar();
          g = Math.min(g, grupos.length - 1); s = 0;
        } else s = Math.min(s, grupo.stories.length - 1);
        mostra();
      }
      function teclas(e) {
        if (e.key === 'Escape') fechar();
        else if (e.key === 'ArrowRight') proximo();
        else if (e.key === 'ArrowLeft') anterior();
      }
  
      // Segurar pausa o story; soltar depois de um toque curto avança/volta
      ['st-esq', 'st-dir'].forEach(cls => {
        const z = ov.querySelector('.' + cls);
        z.addEventListener('pointerdown', () => { tHold = Date.now(); view.classList.add('pausado'); });
        const soltar = () => { segurou = Date.now() - tHold > 300; view.classList.remove('pausado'); };
        z.addEventListener('pointerup', soltar);
        z.addEventListener('pointerleave', () => view.classList.remove('pausado'));
        z.addEventListener('click', () => {
          if (segurou) { segurou = false; return; }
          cls === 'st-dir' ? proximo() : anterior();
        });
      });
      ov.querySelector('.st-x').addEventListener('click', fechar);
      
            // Clicar na foto ou no nome leva ao perfil (o meu ou o de quem postou)
            const irPerfil = () => {
                const url = urlPerfil(grupos[g]);   // pega o grupo atual antes de fechar
                fechar();
                location.href = url;
              };
              ['.st-av', '.st-info'].forEach(sel => {
                const n = ov.querySelector(sel);
                n.classList.add('st-link');
                n.setAttribute('role', 'link');
                n.tabIndex = 0;
                n.addEventListener('click', irPerfil);
                n.addEventListener('keydown', e => { if (e.key === 'Enter') irPerfil(); });
              });
              
      ov.addEventListener('click', e => { if (e.target === ov) fechar(); });
      document.addEventListener('keydown', teclas);
      mostra();
    }
  
    // ---------- faixa de stories (Journal) ----------
    async function buscarAtivos() {
      const r = await fetch(API_BASE + '/stories/ativos', { headers: authHeaders(), cache: 'no-store' });
      if (!r.ok) throw new Error('falhou');
      return r.json();
    }
  
    function agrupar(lista) {
      const mapa = new Map();
      lista.slice().sort((a, b) => new Date(a.criadoEm) - new Date(b.criadoEm)).forEach(s => {
        if (!mapa.has(s.idUsuario)) {
          mapa.set(s.idUsuario, { idUsuario: s.idUsuario, autor: s.autor, autorFoto: s.autorFoto, meu: !!s.meu, stories: [] });
        }
        mapa.get(s.idUsuario).stories.push(s);
      });
      return [...mapa.values()].sort((a, b) => (b.meu ? 1 : 0) - (a.meu ? 1 : 0));   // o meu primeiro
    }
  
    function montarBarra(el) {
        if (!el || !token()) return;
        el.classList.add('st-bar');
        let itens = [];
        const pintar = () => itens.forEach(({ b, grupo }) => b.classList.toggle('visto', todosVistos(grupo.stories)));
    
        async function render() {
          let lista;
          try { lista = await buscarAtivos(); } catch (e) { return; }
          const grupos = agrupar(lista);
          el.innerHTML = '';
          el.hidden = !grupos.length;
          itens = [];
          grupos.forEach((grupo, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'st-item';
            b.innerHTML = '<div class="st-ring"><img alt=""></div><span></span>';
            b.querySelector('img').src = fotoUrl(grupo.autorFoto);
            b.querySelector('span').textContent = grupo.meu ? 'Você' : grupo.autor;
            b.addEventListener('click', () => abrir(grupos, i));
            el.appendChild(b);
            itens.push({ b, grupo });
          });
          pintar();
        }
        window.addEventListener('nw-story', render);
        window.addEventListener('nw-story-visto', pintar);   // fica cinza assim que a pessoa vê
        setInterval(render, 5 * 60 * 1000);
        render();
      }
  
    
    window.NWStories = { abrir, montarBarra, todosVistos };
  })();