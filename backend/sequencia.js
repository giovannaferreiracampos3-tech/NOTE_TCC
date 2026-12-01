/* sequencia.js – NoteWave – sequência de estudos e recorde.
   Usado pelo perfilApi.js e pelo server.js (ao salvar o progresso). */

   const DIA_MS = 86400000;

   // Aceita o texto JSON salvo no banco ou uma lista já pronta; devolve só datas 'AAAA-MM-DD'
   function lerDias(valor) {
     let d = valor;
     if (typeof d === 'string') {
       try { d = JSON.parse(d); } catch (e) { d = []; }
     }
     return Array.isArray(d) ? d.filter(x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)) : [];
   }
   
   // Dias seguidos de estudo (fuso de São Paulo). Se ainda não estudou hoje, conta a partir de ontem.
   function sequenciaDeDias(dias) {
     const set = new Set(dias);
     const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
     const d = new Date(hoje + 'T12:00:00Z');
     const iso = x => x.toISOString().slice(0, 10);
     if (!set.has(iso(d))) d.setUTCDate(d.getUTCDate() - 1);
     let n = 0;
     while (set.has(iso(d)) && n < 3650) { n++; d.setUTCDate(d.getUTCDate() - 1); }
     return n;
   }
   
   // Maior sequência encontrada dentro da lista de dias
   function maiorSequencia(dias) {
     const ordenados = [...new Set(dias)].sort();
     let melhor = 0, atual = 0, anterior = null;
     for (const d of ordenados) {
       const t = Date.parse(d + 'T12:00:00Z');
       atual = (anterior !== null && Math.round((t - anterior) / DIA_MS) === 1) ? atual + 1 : 1;
       if (atual > melhor) melhor = atual;
       anterior = t;
     }
     return melhor;
   }
   
   // Guarda o recorde na conta (só sobe, nunca desce) e devolve o valor guardado.
   // O navegador só mantém os últimos 120 dias, por isso o recorde fica salvo à parte.
   async function registrarRecorde(db, idUsuario, valorDias) {
     const dias = lerDias(valorDias);
     const novo = Math.max(maiorSequencia(dias), sequenciaDeDias(dias));
     const { rows } = await db.query(
       'UPDATE usuarios SET recorde_sequencia = GREATEST(recorde_sequencia, $1) WHERE id_usuario = $2 RETURNING recorde_sequencia',
       [novo, idUsuario]);
     return rows[0] ? rows[0].recorde_sequencia : novo;
   }
   
   module.exports = { lerDias, sequenciaDeDias, maiorSequencia, registrarRecorde };