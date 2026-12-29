// Painel de controles montado automaticamente a partir da declaração do efeito.
(function (E) {
  'use strict';

  function el(tag, attrs, filhos) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (filhos || []).forEach(f => f && n.appendChild(f));
    return n;
  }
  E.el = el;

  function casasDecimais(passo) {
    const s = String(passo);
    return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1;
  }

  // Cria o campo de um controle. obter() lê o valor atual; definir(v) grava e avisa a mudança.
  function criarCampo(c, obter, definir, compacto) {
    const caixa = el('div', { class: 'ctl ctl-' + c.tipo + (compacto ? ' compacto' : '') });
    const rotulo = el('label', { class: 'ctl-rotulo' }, [document.createTextNode(c.rotulo || c.id)]);
    const ajuda = c.ajuda ? el('small', { class: 'ctl-ajuda', text: c.ajuda }) : null;

    switch (c.tipo) {
      case 'numero':
      case 'inteiro': {
        const passo = c.tipo === 'inteiro' ? 1 : (c.passo || 0.01);
        const casas = casasDecimais(passo);
        const min = c.min !== undefined ? c.min : 0;
        const max = c.max !== undefined ? c.max : 100;
        const faixa = el('input', { type: 'range', min, max, step: passo });
        const num = el('input', { type: 'number', min, max, step: passo, class: 'num' });
        const unidade = c.unidade ? el('span', { class: 'unidade', text: c.unidade }) : null;
        faixa.value = num.value = obter();
        const aplicar = v => {
          v = parseFloat(v);
          if (isNaN(v)) return;
          v = Math.min(max, Math.max(min, v));
          v = c.tipo === 'inteiro' ? Math.round(v) : parseFloat(v.toFixed(casas));
          definir(v);
        };
        faixa.addEventListener('input', () => { num.value = faixa.value; aplicar(faixa.value); });
        num.addEventListener('change', () => { aplicar(num.value); num.value = faixa.value = obter(); });
        caixa.append(rotulo, el('div', { class: 'linha' }, [faixa, num, unidade]));
        break;
      }
      case 'texto': {
        const inp = el('input', { type: 'text', value: obter() });
        if (c.max) inp.maxLength = c.max;
        inp.addEventListener('input', () => definir(inp.value));
        if (compacto) inp.placeholder = c.rotulo || '';
        caixa.append(rotulo, inp);
        break;
      }
      case 'textoLongo': {
        const ta = el('textarea', { rows: c.linhas || 3 });
        ta.value = obter();
        ta.addEventListener('input', () => definir(ta.value));
        caixa.append(rotulo, ta);
        break;
      }
      case 'booleano': {
        const cb = el('input', { type: 'checkbox' });
        cb.checked = !!obter();
        cb.addEventListener('change', () => definir(cb.checked));
        rotulo.prepend(cb);
        rotulo.classList.add('ctl-check');
        caixa.append(rotulo);
        break;
      }
      case 'opcoes': {
        const sel = el('select');
        E.opcoesDoControle(c).forEach(([v, r]) => sel.appendChild(el('option', { value: v, text: r })));
        sel.value = obter();
        sel.addEventListener('change', () => definir(sel.value));
        caixa.append(rotulo, sel);
        break;
      }
      case 'cor': {
        const sel = el('select');
        for (const k in E.temas.PAPEIS) sel.appendChild(el('option', { value: 'tema:' + k, text: 'Tema: ' + E.temas.PAPEIS[k] }));
        sel.appendChild(el('option', { value: 'livre', text: 'Personalizada' }));
        const cor = el('input', { type: 'color' });
        const sincronizar = () => {
          const v = obter();
          const livre = !(typeof v === 'string' && v.indexOf('tema:') === 0);
          sel.value = livre ? 'livre' : v;
          cor.value = livre ? v : E.temas.resolverCor(v, E.temaAtual ? E.temaAtual() : { cores: {} }) || '#888888';
          cor.classList.toggle('apagado', !livre);
        };
        sel.addEventListener('change', () => { definir(sel.value === 'livre' ? cor.value : sel.value); sincronizar(); });
        cor.addEventListener('input', () => { definir(cor.value); sincronizar(); });
        sincronizar();
        caixa._sincronizarCor = sincronizar;
        caixa.append(rotulo, el('div', { class: 'linha' }, [sel, cor]));
        break;
      }
      case 'imagem': {
        const inp = el('input', { type: 'file', accept: 'image/*' });
        const info = el('small', { class: 'ctl-ajuda', text: obter() ? 'Imagem carregada.' : 'Nenhuma imagem.' });
        inp.addEventListener('change', () => {
          const f = inp.files[0];
          if (!f) return;
          const img = new Image();
          img.onload = () => { info.textContent = f.name; definir(img); };
          img.src = URL.createObjectURL(f);
        });
        caixa.append(rotulo, inp, info);
        break;
      }
      case 'lista': {
        const corpo = el('div', { class: 'lista' });
        const desenharLista = () => {
          corpo.innerHTML = '';
          const itens = obter();
          itens.forEach((item, i) => {
            const linha = el('div', { class: 'lista-item' });
            const campos = el('div', { class: 'lista-campos' });
            (c.itens || []).forEach(sub => {
              if (item[sub.id] === undefined) item[sub.id] = E.padraoDoControle(sub);
              campos.appendChild(criarCampo(sub, () => item[sub.id], v => { item[sub.id] = v; definir(itens); }, true));
            });
            const mover = (de, para) => {
              if (para < 0 || para >= itens.length) return;
              const [x] = itens.splice(de, 1);
              itens.splice(para, 0, x);
              definir(itens); desenharLista();
            };
            const botoes = el('div', { class: 'lista-botoes' }, [
              el('button', { type: 'button', title: 'Subir', text: '↑', onclick: () => mover(i, i - 1) }),
              el('button', { type: 'button', title: 'Descer', text: '↓', onclick: () => mover(i, i + 1) }),
              el('button', { type: 'button', title: 'Remover', text: '✕', onclick: () => { itens.splice(i, 1); definir(itens); desenharLista(); } }),
            ]);
            linha.append(campos, botoes);
            corpo.appendChild(linha);
          });
          const podeAdicionar = !c.max || itens.length < c.max;
          if (podeAdicionar) {
            corpo.appendChild(el('button', {
              type: 'button', class: 'lista-add', text: '+ Adicionar',
              onclick: () => {
                const novo = {};
                (c.itens || []).forEach(sub => { novo[sub.id] = E.padraoDoControle(sub); });
                itens.push(novo); definir(itens); desenharLista();
              },
            }));
          }
        };
        desenharLista();
        caixa.append(rotulo, corpo);
        break;
      }
    }
    if (ajuda) caixa.appendChild(ajuda);
    return caixa;
  }

  /**
   * Monta o painel do efeito.
   * valores: objeto com os valores atuais (é alterado diretamente).
   * aoMudar(id): chamado a cada mudança.
   * Devolve { sincronizarCores } para atualizar as amostras quando o tema muda.
   */
  function montar(container, def, valores, aoMudar) {
    container.innerHTML = '';
    const blocos = [];
    let grupo = container;

    const atualizarVisibilidade = () => {
      blocos.forEach(({ c, no }) => {
        let visivel = true;
        try { visivel = !c.visivelSe || !!c.visivelSe(valores); } catch (e) { visivel = true; }
        no.style.display = visivel ? '' : 'none';
      });
    };

    def.controles.forEach(c => {
      if (c.secao) {
        grupo = el('div', { class: 'grupo' }, [el('h4', { text: c.secao })]);
        container.appendChild(grupo);
        return;
      }
      if (valores[c.id] === undefined) valores[c.id] = E.padraoDoControle(c);
      const no = criarCampo(c, () => valores[c.id], v => {
        valores[c.id] = v;
        atualizarVisibilidade();
        aoMudar(c.id);
      });
      blocos.push({ c, no });
      grupo.appendChild(no);
    });
    atualizarVisibilidade();

    return {
      sincronizarCores() {
        container.querySelectorAll('.ctl-cor').forEach(n => n._sincronizarCor && n._sincronizarCor());
      },
    };
  }

  E.controles = { montar, criarCampo };
})(window.Estudio);
