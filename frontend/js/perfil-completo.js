/* NoteWave – Perfil completo: bio, seguidores e seguindo, recorde, desafios,
   progresso geral, título, instrumento/gênero favoritos e privacidade.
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
  
    // Título escolhido pela pessoa (aparece embaixo do nome)
    function desenharTitulo() {
      $('pcTitulo').hidden = !perfil.titulo;
      $('pcTitulo').textContent = '🎼 ' + (perfil.titulo || '');
    }
  
    // Instrumento e gênero favoritos (etiquetas)
    function desenharTags() {
      const box = $('pcTagsLista');
      box.innerHTML = '';
      const add = (icone, texto) => {
        const s = document.createElement('span');
        s.className = 'pc-tag';
        s.textContent = icone + ' ' + texto;
        box.appendChild(s);
      };
      if (perfil.instrumento) add(perfil.instrumento.icone, perfil.instrumento.nome);
      if (perfil.genero) add('🎶', perfil.genero);
      const tem = box.children.length > 0;
      $('pcBtnGostos').hidden = !perfil.souEu;
      $('pcBtnGostos').textContent = (tem || perfil.titulo) ? 'Editar título e gostos' : 'Escolher título, instrumento e gênero';
      $('pcTags').hidden = !tem && !perfil.souEu;
    }
  
    function desenharProgresso() {
      const p = perfil.progressoGeral;
      $('pcProgresso').hidden = p === null || p === undefined;
      if (p === null || p === undefined) return;
      $('pcProgTexto').textContent = p + '%';
      $('pcProgBarra').style.width = Math.max(0, Math.min(100, p)) + '%';
    }
  
    function desenhar() {
      const restrito = !!perfil.restrito;
      const stats1 = document.querySelector('.pc-stats:not(#pcStats2)');
  
      $('pcFoto').src = fotoUrl(perfil.foto);
      $('pcNome').textContent = perfil.nome;
      document.title = 'NoteWave - ' + perfil.nome;
  
      // Perfil fechado: esconde o que só quem pode ver enxerga
      ['pcDesde', 'pcTitulo', 'pcTags', 'pcProgresso'].forEach(id => { if (restrito) $(id).hidden = true; });
      if (stats1) stats1.hidden = restrito;
      $('pcStats2').hidden = restrito;
      $('pcRestrito').hidden = !restrito;
      $('pcRestrito').textContent = perfil.privacidade === 'seguidores'
        ? '🔒 Siga ' + perfil.nome + ' para ver o perfil completo.'
        : '🔒 Este perfil é privado.';
  
      if (!restrito) {
        $('pcDesde').hidden = false;
        $('pcDesde').textContent = perfil.desde
          ? 'No NoteWave desde ' + new Date(perfil.desde).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
          : '';
        desenharTitulo();
        $('pcSeq').textContent = perfil.sequencia;
        $('pcMoedas').textContent = perfil.moedas;
        $('pcRecorde').textContent = perfil.recorde;
        $('pcSeqDesafios').textContent = perfil.sequenciaDesafios;
        $('pcMedalhas').textContent = perfil.medalhas;
        desenharProgresso();
        desenharTags();
      }
  
      mostrarBio();
      desenharContagens();
      $('pcEditarAvatar').hidden = !perfil.souEu;
      $('pcBtnEditarBio').hidden = !perfil.souEu;
      $('pcAbaBuscar').hidden = !perfil.souEu;
      $('pcBtnSeguir').hidden = perfil.souEu;
      if (!perfil.souEu) pintarSeguir();
  
      // Privacidade: só no meu perfil
      $('pcPriv').hidden = !perfil.souEu;
      if (perfil.souEu) $('pcSelPriv').value = perfil.privacidade || 'publico';

      if (window.nwPerfilDesenhado) window.nwPerfilDesenhado(perfil, api);
    }
  
    async function recarregarPerfil() {
      perfil = await api('/' + encodeURIComponent(perfil.id));
      desenhar();
      abrirAba(aba === 'buscar' && !perfil.souEu ? 'seguindo' : aba);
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
  
    // ---------------- editar instrumento e gênero ----------------
    const gostosEdit = $('pcGostosEdit'), gostosMsg = $('pcGostosMsg');
    let opcoes = null;
  
    async function carregarOpcoes() {
      if (opcoes) return opcoes;
      const d = await api('/opcoes');
      const preencher = (sel, itens) => {
        sel.innerHTML = '';
        sel.add(new Option('— nenhum —', ''));
        itens.forEach(t => sel.add(new Option(t, t)));
      };
      preencher($('pcSelPapel'), d.papeis);
      preencher($('pcSelInstrumento'), d.instrumentos.map(i => i.nome));
      preencher($('pcSelGenero'), d.generos);
      opcoes = d;
      return d;
    }
  
    function fecharGostos() {
      gostosEdit.hidden = true;
      $('pcBtnGostos').hidden = !perfil.souEu;
    }
  
    $('pcBtnGostos').addEventListener('click', async () => {
      gostosMsg.textContent = '';
      try { await carregarOpcoes(); }
      catch (e) { alert(e.message); return; }
      $('pcSelPapel').value = perfil.titulo || '';
      $('pcSelInstrumento').value = perfil.instrumento ? perfil.instrumento.nome : '';
      $('pcSelGenero').value = perfil.genero || '';
      gostosEdit.hidden = false;
      $('pcBtnGostos').hidden = true;
    });
    $('pcGostosCancelar').addEventListener('click', fecharGostos);
    $('pcGostosSalvar').addEventListener('click', async () => {
      const b = $('pcGostosSalvar');
      b.disabled = true; gostosMsg.textContent = '';
      try {
        const d = await api('/me/gostos', {
          method: 'PUT',
          body: JSON.stringify({ papel: $('pcSelPapel').value, instrumento: $('pcSelInstrumento').value, genero: $('pcSelGenero').value })
        });
        perfil.titulo = d.titulo;
        perfil.instrumento = d.instrumento;
        perfil.genero = d.genero;
        desenharTitulo();
        desenharTags();
        fecharGostos();
      } catch (e) { gostosMsg.textContent = e.message; }
      finally { b.disabled = false; }
    });
  
    // ---------------- privacidade ----------------
    $('pcSelPriv').addEventListener('change', async () => {
      const sel = $('pcSelPriv'), msg = $('pcPrivMsg'), anterior = perfil.privacidade || 'publico';
      sel.disabled = true; msg.textContent = '';
      try {
        const d = await api('/me/privacidade', { method: 'PUT', body: JSON.stringify({ privacidade: sel.value }) });
        perfil.privacidade = d.privacidade;
        msg.textContent = 'Salvo ✓';
        setTimeout(() => { if (msg.textContent === 'Salvo ✓') msg.textContent = ''; }, 2000);
      } catch (e) {
        sel.value = anterior;
        msg.textContent = e.message;
      } finally { sel.disabled = false; }
    });
  
    // ---------------- seguir (botão do perfil de outra pessoa) ----------------
    $('pcBtnSeguir').addEventListener('click', async () => {
      const b = $('pcBtnSeguir');
      b.disabled = true;
      try {
        await api('/' + perfil.id + '/seguir', { method: perfil.euSigo ? 'DELETE' : 'POST' });
        if (perfil.privacidade && perfil.privacidade !== 'publico') {
          await recarregarPerfil();            // seguir ou deixar de seguir muda o que dá para ver
        } else {
          perfil.euSigo = !perfil.euSigo;
          perfil.seguidores += perfil.euSigo ? 1 : -1;
          pintarSeguir(); desenharContagens();
          if (aba === 'seguidores') abrirAba('seguidores');
        }
      } catch (e) { alert(e.message); }
      finally { b.disabled = false; }
    });
  
    // ---------------- abas e listas ----------------
    const lista = $('pcLista');
  
    function vazio(texto, comBotaoConvidar) {
      lista.innerHTML = '';
      const d = document.createElement('div'); d.className = 'pc-vazio';
      const img = document.createElement('img'); img.src = '../img/nota.png'; img.alt = '';
      const p = document.createElement('p'); p.textContent = texto;
      d.append(img, p);
      if (comBotaoConvidar) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn-primary pc-convidar';
        b.innerHTML = '<i class="ph ph-share-network"></i><span>Convidar amigos</span>';
        b.addEventListener('click', () => convidarAmigos(b));
        d.appendChild(b);
      }
      lista.appendChild(d);
    }
  
    // Copia o link do NoteWave e abre a tela de compartilhar (quando o aparelho tem)
    async function convidarAmigos(botao) {
      const rotulo = botao.querySelector('span');
      const original = rotulo.textContent;
      const url = new URL('login.html', location.href).href;
      const texto = 'Estou aprendendo música no NoteWave! Vem aprender comigo 🎵';
  
      let copiou = false;
      try { await navigator.clipboard.writeText(texto + ' ' + url); copiou = true; } catch (e) {}
  
      if (navigator.share) {
        try { await navigator.share({ title: 'NoteWave', text: texto, url }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      if (copiou) {
        rotulo.textContent = 'Link copiado! ✓';
        setTimeout(() => { rotulo.textContent = original; }, 2200);
      } else {
        window.prompt('Copie o link e envie para seus amigos:', url);
      }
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
      if (!itens.length) { vazio(textoVazio(), aba === 'seguidores' && perfil.souEu); return; }
      lista.innerHTML = '';
      itens.forEach(p => lista.appendChild(linhaPessoa(p)));
    }
  
    function pintarAbas() {
      document.querySelectorAll('.pc-abas button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
      $('pcBusca').hidden = aba !== 'buscar';
    }
  
    async function abrirAba(nova) {
      aba = nova; pintarAbas();
      if (perfil.restrito) {
        vazio(perfil.privacidade === 'seguidores'
          ? 'Siga ' + perfil.nome + ' para ver quem ela segue e quem a segue.'
          : 'As listas deste perfil são privadas.');
        return;
      }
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