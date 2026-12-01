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

        /* foto ou avatar do usuário no botão Perfil */
        function carregarFoto() {
            var link = menu.querySelector('a.nw-item[href$="perfil.html"]');
            if (!link) return;
            var svg = link.querySelector('svg.nw-ic');
            var img = link.querySelector('.nw-foto');
            if (!svg || !img) return;
      
            /* >>> TROQUE estes nomes pelos que o seu site usa para salvar a foto <<< */
            var chaves = ['fotoPerfil', 'userPhoto', 'profilePhoto', 'userAvatar', 'avatar', 'avatarUrl'];
            var src = null;
            try {
              for (var i = 0; i < chaves.length && !src; i++) {
                src = localStorage.getItem(chaves[i]);
              }
            } catch (e) {}
      
            if (src) {
              img.src = src;
              img.hidden = false;
              svg.style.display = 'none';
            } else {
              img.hidden = true;
              svg.style.display = '';
            }
          }
          img_erro();
          function img_erro() {
            var img = menu.querySelector('.nw-foto');
            if (img) img.addEventListener('error', function () {
              img.hidden = true;
              var svg = img.parentNode.querySelector('svg.nw-ic');
              if (svg) svg.style.display = '';
            });
          }
          carregarFoto();
          window.addEventListener('storage', carregarFoto);
  
    marcarMais();
    var item = menu.querySelector('.nw-list .active');
    if (item) item.scrollIntoView({ block: 'nearest' });
  })();