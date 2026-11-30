(function (NW) {
    'use strict';
  
    const runner = document.getElementById('nw-runner');
    const saldoEl = document.getElementById('nwr-saldo');
  
    // ---------- tema: liga o modo escuro do site ao visual escuro do Runner ----------
    function sincronizarTema() {
      if (!runner) return;
      const escuro = document.documentElement.classList.contains('dark-mode') ||
                     document.body.classList.contains('dark-mode');
      runner.setAttribute('data-tema', escuro ? 'escuro' : 'claro');
    }
    sincronizarTema();
    new MutationObserver(sincronizarTema).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sincronizarTema).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  
    // ---------- saldo de moedas ----------
    function atualizarSaldo(v) { if (saldoEl && v != null) saldoEl.textContent = v; }
  
    // ---------- interface dos desafios ----------
    NW.desafiosUI.iniciar({
      irParaAba: function () { location.href = '../html/notinha-runner.html'; },
      atualizarSaldo: atualizarSaldo
    });
  
    // saldo inicial (ajuste o nome da função conforme o seu api.js)
    try {
      const p = NW.api.obterSaldo ? NW.api.obterSaldo() : NW.api.obterLoja && NW.api.obterLoja();
      if (p && p.then) p.then(function (r) { atualizarSaldo(typeof r === 'object' ? r.saldo : r); }).catch(function () {});
    } catch (e) { /* o saldo atualiza ao resgatar */ }
  })(window.NWRunner = window.NWRunner || {});