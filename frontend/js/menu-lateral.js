/* Menu NoteWave: marca a página atual e controla o botão "Mais" */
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
  
    marcarMais();
    var item = menu.querySelector('.nw-list .active');
    if (item) item.scrollIntoView({ block: 'nearest' });
  })();