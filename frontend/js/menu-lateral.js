/* Menu NoteWave: marca a página atual, controla o botão "Mais" e mostra a foto/avatar no Perfil */
(function () {
    var menu = document.getElementById('nwMenu');
    if (!menu) return;
    var botao = menu.querySelector('.nw-more');
    var janela = menu.querySelector('.nw-popup');
  
    function nome(caminho) { return caminho.split('/').pop().replace(/\.html$/, ''); }
    var atual = nome(location.pathname);
  
    menu.querySelectorAll('a.nw-item, a.nw-link').forEach(function (a) {
      if (nome(a.getAttribute('href')) === atual) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
    });
  
    /* se a página atual está dentro do "Mais", destaca o botão "Mais" */
    function marcarMais() {
      var ativo = menu.querySelector('.active');
      var visivelNaBarra = Array.prototype.some.call(
        menu.querySelectorAll('a.nw-item.active'),
        function (a) { return a.offsetParent !== null; });
      botao.classList.toggle('active', !!ativo && !visivelNaBarra);
    }
  
    function abrir(sim) {
      janela.hidden = !sim;
      botao.setAttribute('aria-expanded', String(sim));
    }
  
    botao.addEventListener('click', function () { abrir(janela.hidden); });
    document.addEventListener('click', function (e) {
      if (!botao.contains(e.target) && !janela.contains(e.target)) abrir(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !janela.hidden) { abrir(false); botao.focus(); }
    });
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && e.relatedTarget !== botao && !janela.contains(e.relatedTarget)) abrir(false);
    });
    window.addEventListener('resize', function () { abrir(false); marcarMais(); });
  
    /* ---------- foto ou avatar do usuário no botão Perfil ---------- */
    var CHAVE = 'nwMenuFoto';
    var linkPerfil = menu.querySelector('a.nw-item[href$="perfil.html"]');
    var svgPerfil = linkPerfil && linkPerfil.querySelector('svg.nw-ic');
    var imgPerfil = linkPerfil && linkPerfil.querySelector('.nw-foto');
  
    function lerGuardada() {
      try { return localStorage.getItem(CHAVE); } catch (e) { return null; }
    }
    function guardar(src) {
      try { localStorage.setItem(CHAVE, src); } catch (e) {}
    }
    function esquecer() {
      try { localStorage.removeItem(CHAVE); } catch (e) {}
    }
    /* a imagem padrão (nota.png) não conta como foto do usuário */
    function ehPadrao(src) { return !src || /nota\.png/i.test(src); }
  
    function mostrar(src) {
      if (!imgPerfil || !svgPerfil) return;
      if (src) {
        imgPerfil.src = src;
        imgPerfil.hidden = false;
        svgPerfil.style.display = 'none';
      } else {
        imgPerfil.hidden = true;
        svgPerfil.style.display = '';
      }
    }
  
    if (imgPerfil) {
      /* se a imagem quebrar, volta o ícone genérico */
      imgPerfil.addEventListener('error', function () { mostrar(null); });
    }
  
    /* ao sair da conta, apaga a cópia da foto */
    var sair = menu.querySelector('.nw-logout');
    if (sair) sair.addEventListener('click', esquecer);
  
    function iniciarFoto() {
      /* começa mostrando a cópia guardada (se existir) */
      mostrar(lerGuardada());
  
      /* na página de Perfil, acompanha a foto/avatar que está aparecendo lá */
      var fonte = document.getElementById('avatarImage');
      if (!fonte) return;
  
      function atualizar() {
        var src = fonte.currentSrc || fonte.src;
        if (ehPadrao(src)) return;
        mostrar(src);
        guardar(src);
      }
      atualizar();
      fonte.addEventListener('load', atualizar);
      new MutationObserver(atualizar).observe(fonte, { attributes: true, attributeFilter: ['src'] });
    }
  
    /* este arquivo carrega antes do conteúdo da página, então espera o HTML terminar */
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', iniciarFoto);
    } else {
      iniciarFoto();
    }
  
    marcarMais();
    var item = menu.querySelector('.nw-list .active');
    if (item) item.scrollIntoView({ block: 'nearest' });
  })();