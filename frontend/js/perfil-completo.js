/* NoteWave – Perfil completo: bio, seguidores e seguindo.
   Abre o meu perfil por padrão; com ?u=ID abre o de outra pessoa. */
   document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    const ls = window.localStorage;
  
    const API_BASE = window.NW_API_BASE
      || (window.NW_API_PROGRESSO ? window.NW_API_PROGRESSO.replace(/\/progresso\/?$/, '') : '')
      || 'https://note-tcc-backend.vercel.app/api';
    const HOST = API_BASE.replace(/\/api\/?$/, '');
    const fotoUrl = p => !p ? '../img/nota.png' : /^https?:|^data:|^blob:/.test(p) ? p : HOST + p;
    const token = () => ls.getItem('token');
    const BIO_MAX = 200;                       // o servidor confere de novo: se mudar aqui, mude no perfilApi.js
    const alvo = new URLSearchParams(location.search).get('u') || 'me';
  
    let perfil = null;
    let aba = 'seguindo';
  
    async function api(caminho, opcoes = {}) {
      const headers = { Authorization: 'Bearer ' + token() };
      if (opcoes.body) headers['Content-Type'] = 'application/json';
      let r;
      try { r = await fetch(API_BASE + '/perfil' + caminho, { ...opcoes, headers, cache: 'no-store' }); }
      catch (e) { throw new Error('Não foi possível falar com o servidor.'); }
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) throw new Error('Sua sessão expirou. Entre de novo.');
      if (!r.ok) throw new Error(d.erro || 'Algo deu errado. Tente de novo.');
      return d;
    }
  
    // ---------------- cabeçalho do perfil ----------------
    function mostrarBio() {
      const el = $('pcBio'), bio = perfil.bio || '';
      el.textContent = bio || (perfil.souEu ? 'Conte um pouco sobre você…' : '');   // textContent: a bio nunca vira HTML
      el.classList.toggle('vazia', !bio);
      el.hidden = !bio && !perfil.souEu;
    }
    function desenharContagens() {
      $('pcQtdSeguindo').textContent = perfil.seguindo;
      $('pcQtdSeguidores').textContent = perfil.seguidores;
    }
    function pintarSeguir() {
      const b = $('pcBtnSeguir');
      b.textContent = perfil.euSigo ? 'Seguindo' : 'Seguir';
      b.className = perfil.euSigo ? 'btn-secondary' : 'btn-primary';
    }
    function desenhar() {
      $('pcFoto').src = fotoUrl(perfil.foto);
      $('pcNome').textContent = perfil.nome;
      document.title = 'NoteWave - ' + perfil.nome;
      $('pcDesde').textContent = perfil.desde
        ? 'No NoteWave desde ' + new Date(perfil.desde).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
        : '';
      mostrarBio();
      $('pcSeq').textContent = perfil.sequencia;
      $('pcMoedas').textContent = perfil.moedas;
      desenharContagens();
      $('pcEditarAvatar').hidden = !perfil.souEu;
      $('pcBtnEditarBio').hidden = !perfil.souEu;
      $('pcAbaBuscar').hidden = !perfil.souEu;
      $('pcBtnSeguir').hidden = perfil.souEu;
      if (!perfil.souEu) pintarSeguir();
    }
  
    // ---------------- editar bio ----------------
    const bioEdit = $('pcBioEdit'), bioTexto = $('pcBioTexto'), bioMsg = $('pcBioMsg');
    bioTexto.maxLength = BIO_MAX;
    const atualizarContador = () => { $('pcBioContador').textContent = [...bioTexto.value].length + '/' + BIO_MAX; };
  
    $('pcBtnEditarBio').addEventListener('click', () => {
      bioTexto.value = perfil.bio || '';
      atualizarContador();
      bioMsg.textContent = '';
      bioEdit.hidden = false;
      $('pcBio').hidden = true;
      $('pcBtnEditarBio').hidden = true;
      bioTexto.focus();
    });
    function fecharEdicao() {
      bioEdit.hidden = true;
      $('pcBtnEditarBio').hidden = !perfil.souEu;
      mostrarBio();
    }
    $('pcBioCancelar').addEventListener('click', fecharEdicao);
    bioTexto.addEventListener('input', atualizarContador);
    $('pcBioSalvar').addEventListener('click', async () => {
      const b = $('pcBioSalvar');
      b.disabled = true; bioMsg.textContent = '';
      try {
        const d = await api('/me/bio', { method: 'PUT', body: JSON.stringify({ bio: bioTexto.value }) });
        perfil.bio = d.bio;
        fecharEdicao();
      } catch (e) { bioMsg.textContent = e.message; }
      finally { b.disabled = false; }
    });
  
    // ---------------- seguir (botão do perfil de outra pessoa) ----------------
    $('pcBtnSeguir').addEventListener('click', async () => {
      const b = $('pcBtnSeguir');
      b.disabled = true;
      try {
        await api('/' + perfil.id + '/seguir', { method: perfil.euSigo ? 'DELETE' : 'POST' });
        perfil.euSigo = !perfil.euSigo;
        perfil.seguidores += perfil.euSigo ? 1 : -1;
        pintarSeguir(); desenharContagens();
        if (aba === 'seguidores') abrirAba('seguidores');
      } catch (e) { alert(e.message); }
      finally { b.disabled = false; }
    });
  
    // ---------------- abas e listas ----------------
    const lista = $('pcLista');
  
    function vazio(texto) {
      lista.innerHTML = '';
      const d = document.createElement('div'); d.className = 'pc-vazio';
      const img = document.createElement('img'); img.src = '../img/nota.png'; img.alt = '';
      const p = document.createElement('p'); p.textContent = texto;
      d.append(img, p); lista.appendChild(d);
    }
  
    function textoVazio() {
      if (aba === 'seguindo') {
        return perfil.souEu ? 'Você ainda não segue ninguém. Use a aba Buscar para encontrar pessoas!'
                            : perfil.nome + ' ainda não segue ninguém.';
      }
      return perfil.souEu ? 'Aprender é mais divertido quando a gente se junta! Convide amigos para o NoteWave.'
                          : perfil.nome + ' ainda não tem seguidores.';
    }
  
    function linhaPessoa(p) {
      const li = document.createElement('div'); li.className = 'pc-pessoa';
      const a = document.createElement('a'); a.className = 'pc-pessoa-link';
      a.href = 'perfil-completo.html?u=' + encodeURIComponent(p.id);
      const img = document.createElement('img'); img.src = fotoUrl(p.foto); img.alt = '';
      const nome = document.createElement('span'); nome.textContent = p.nome;
      a.append(img, nome); li.appendChild(a);
  
      if (p.equipe) {
        const s = document.createElement('em'); s.className = 'pc-selo'; s.textContent = 'Equipe';
        li.appendChild(s);
      }
      if (!p.eu) {
        const b = document.createElement('button'); b.type = 'button';
        const pintar = () => { b.textContent = p.euSigo ? 'Seguindo' : 'Seguir'; b.className = 'pc-seg' + (p.euSigo ? ' seguindo' : ''); };
        pintar();
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await api('/' + p.id + '/seguir', { method: p.euSigo ? 'DELETE' : 'POST' });
            p.euSigo = !p.euSigo; pintar();
            if (perfil.souEu) { perfil.seguindo += p.euSigo ? 1 : -1; desenharContagens(); }
          } catch (e) { alert(e.message); }
          finally { b.disabled = false; }
        });
        li.appendChild(b);
      }
      return li;
    }
  
    function desenharLista(itens) {
      if (!itens.length) { vazio(textoVazio()); return; }
      lista.innerHTML = '';
      itens.forEach(p => lista.appendChild(linhaPessoa(p)));
    }
  
    function pintarAbas() {
      document.querySelectorAll('.pc-abas button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
      $('pcBusca').hidden = aba !== 'buscar';
    }
  
    async function abrirAba(nova) {
      aba = nova; pintarAbas();
      if (nova === 'buscar') { vazio('Digite pelo menos 2 letras para encontrar pessoas.'); $('pcQ').focus(); return; }
      lista.textContent = 'Carregando…';
      try {
        const itens = await api('/' + perfil.id + '/' + nova);
        if (aba === nova) desenharLista(itens);
      } catch (e) { if (aba === nova) vazio(e.message); }
    }
  
    document.querySelectorAll('[data-aba]').forEach(b =>
      b.addEventListener('click', () => { if (perfil) abrirAba(b.dataset.aba); }));
  
    // ---------------- buscar pessoas ----------------
    let tBusca = null;
    $('pcQ').addEventListener('input', () => { clearTimeout(tBusca); tBusca = setTimeout(buscar, 350); });
    async function buscar() {
      const q = $('pcQ').value.trim();
      if (q.length < 2) { vazio('Digite pelo menos 2 letras para encontrar pessoas.'); return; }
      try {
        const itens = await api('/busca?q=' + encodeURIComponent(q));
        if ($('pcQ').value.trim() !== q || aba !== 'buscar') return;
        if (!itens.length) { vazio('Ninguém encontrado com esse nome.'); return; }
        lista.innerHTML = '';
        itens.forEach(p => lista.appendChild(linhaPessoa(p)));
      } catch (e) { vazio(e.message); }
    }

      // Em perfil de outra pessoa, volta para a página anterior (lista, busca, Journal...)
  $('pcVoltar').addEventListener('click', e => {
    if (perfil && !perfil.souEu && history.length > 1) { e.preventDefault(); history.back(); }
  });
  
    // ---------------- iniciar ----------------
    (async function iniciar() {
      try { perfil = await api('/' + encodeURIComponent(alvo)); }
      catch (e) { $('pcNome').textContent = 'Ops!'; $('pcDesde').textContent = e.message; return; }
      desenhar();
      abrirAba('seguindo');
    })();
  });