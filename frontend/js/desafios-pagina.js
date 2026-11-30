(function (NW) {
    'use strict';
    const saldoEl = document.getElementById('nwr-saldo');
  
    function atualizarSaldo(v) { if (saldoEl && v != null) saldoEl.textContent = v; }
  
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