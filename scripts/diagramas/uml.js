// Peças de UML desenhadas com formas do Excalidraw (usadas pelas descrições dos diagramas)
export const CORES = {
  azul: "#a5d8ff", verde: "#b2f2bb", laranja: "#ffd8a8", roxo: "#d0bfff", amarelo: "#fff3bf",
  vermelho: "#ffc9c9", teal: "#c3fae8", cinza: "#e9ecef", rosa: "#eebefa",
  zonaAzul: "#dbe4ff", zonaRoxa: "#e5dbff", zonaVerde: "#d3f9d8",
  traco: "#1e1e1e", tracoSuave: "#495057", tracoAzul: "#1971c2", tracoVerde: "#2f9e44", tracoRoxo: "#6741d9", tracoLaranja: "#e8590c"
};

export function criarUml(medir) {
  let n = 0;
  const id = prefixo => `${prefixo}-${++n}`;

  const titulo = (x, y, texto, sub = "") => {
    const els = [{ tipo: "texto", id: id("titulo"), x, y, texto, tamanho: 30 }];
    if (sub) els.push({ tipo: "texto", id: id("sub"), x, y: y + 42, texto: sub, tamanho: 17, cor: "#495057" });
    return els;
  };

  // Boneco de ator (cx = centro, y = topo da cabeça); devolve os pontos de ligação
  const ator = (cx, y, nome, o = {}) => {
    const cor = o.cor ?? CORES.traco;
    const els = [
      { tipo: "elipse", id: id("cabeca"), x: cx - 16, y, w: 32, h: 32, fundo: o.fundo ?? CORES.amarelo, cor },
      { tipo: "linha", id: id("corpo"), pontos: [[cx, y + 32], [cx, y + 78]], cor },
      { tipo: "linha", id: id("bracos"), pontos: [[cx - 28, y + 48], [cx + 28, y + 48]], cor },
      { tipo: "linha", id: id("perna"), pontos: [[cx, y + 78], [cx - 22, y + 110]], cor },
      { tipo: "linha", id: id("perna"), pontos: [[cx, y + 78], [cx + 22, y + 110]], cor }
    ];
    let yTexto = y + 118;
    if (o.estereotipo) {
      els.push({ tipo: "texto", id: id("ator-est"), x: cx, y: yTexto, texto: o.estereotipo, tamanho: 14, alinhar: "center", cor: "#495057" });
      yTexto += 20;
    }
    els.push({ tipo: "texto", id: id("ator"), x: cx, y: yTexto, texto: nome, tamanho: 19, alinhar: "center" });
    return { els, cx, topo: y, base: yTexto + 24, esq: cx - 34, dir: cx + 34, meio: y + 52 };
  };

  // Caso de uso (elipse) centrado em (cx, cy)
  const caso = (cx, cy, texto, o = {}) => {
    const tam = o.tamanho ?? 16;
    const m = medir(texto, tam);
    const w = Math.max(o.w ?? 0, m.largura * 1.25 + 34);
    const h = Math.max(o.h ?? 0, m.altura + 34);
    const el = { tipo: "elipse", id: id("caso"), x: cx - w / 2, y: cy - h / 2, w, h, fundo: o.fundo ?? CORES.azul, cor: o.cor ?? CORES.tracoAzul, rotulo: { texto, tamanho: tam } };
    return { els: [el], cx, cy, w, h, esq: cx - w / 2, dir: cx + w / 2, topo: cy - h / 2, base: cy + h / 2 };
  };

  // Classe UML com três compartimentos. Membros: string ou { texto, estatico }
  const classe = (x, y, { nome, estereotipo, atributos = [], metodos = [], fundo = CORES.azul, cor = CORES.tracoAzul, largura = 0 }) => {
    const TAM = 15, LINHA = 21, PAD = 10;
    const textos = [nome, estereotipo || "", ...[...atributos, ...metodos].map(m => (typeof m === "string" ? m : m.texto))];
    const w = Math.max(largura, ...textos.map((t, i) => medir(t, i === 0 ? 19 : TAM).largura + 2 * PAD + 4));
    const hCab = estereotipo ? 54 : 36;
    const hAtr = Math.max(1, atributos.length) * LINHA + PAD;
    const hMet = Math.max(1, metodos.length) * LINHA + PAD;
    const h = hCab + hAtr + hMet;
    const els = [
      { tipo: "ret", id: id("classe"), x, y, w, h, fundo: "#ffffff", cor, aspereza: 0.6 },
      { tipo: "ret", id: id("cab"), x, y, w, h: hCab, fundo, cor, aspereza: 0.6 }
    ];
    if (estereotipo) els.push({ tipo: "texto", id: id("est"), x: x + w / 2, y: y + 6, texto: estereotipo, tamanho: 14, alinhar: "center", cor: "#495057" });
    els.push({ tipo: "texto", id: id("nome"), x: x + w / 2, y: y + hCab - 30, texto: nome, tamanho: 19, alinhar: "center" });
    els.push({ tipo: "linha", id: id("div"), pontos: [[x, y + hCab + hAtr], [x + w, y + hCab + hAtr]], cor, aspereza: 0.6, espessura: 1.5 });
    const membro = (m, yy) => {
      const texto = typeof m === "string" ? m : m.texto;
      els.push({ tipo: "texto", id: id("membro"), x: x + PAD, y: yy, texto, tamanho: TAM });
      if (m.estatico) { // UML: membro estático é sublinhado
        const largura = medir(texto, TAM).largura;
        els.push({ tipo: "linha", id: id("sub"), pontos: [[x + PAD, yy + TAM + 3], [x + PAD + largura, yy + TAM + 3]], espessura: 1, aspereza: 0 });
      }
    };
    atributos.forEach((a, i) => membro(a, y + hCab + PAD / 2 + i * LINHA));
    metodos.forEach((m, i) => membro(m, y + hCab + hAtr + PAD / 2 + i * LINHA));
    return { els, x, y, w, h, cx: x + w / 2, cy: y + h / 2, dir: x + w, base: y + h };
  };

  // Enumeração (classe com um só compartimento)
  const enumeracao = (x, y, nome, valores, o = {}) => {
    const c = classe(x, y, { nome, estereotipo: "«enumeration»", atributos: valores, metodos: [], fundo: o.fundo ?? CORES.amarelo, cor: o.cor ?? "#e67700" });
    c.els.splice(c.els.findIndex(e => e.id.startsWith("div")), 1);
    c.h -= 21 + 10; c.els[0].h = c.h; c.base = c.y + c.h;
    return c;
  };

  // Pacote UML (pasta com aba)
  const pacote = (x, y, w, h, nome, o = {}) => {
    const cor = o.cor ?? CORES.tracoRoxo;
    const mAba = medir(nome, 18);
    return {
      els: [
        { tipo: "ret", id: id("aba"), x, y, w: mAba.largura + 30, h: 34, fundo: o.fundo ?? CORES.roxo, cor, aspereza: 0.8 },
        { tipo: "texto", id: id("pac-nome"), x: x + 15, y: y + 6, texto: nome, tamanho: 18 },
        { tipo: "ret", id: id("pacote"), x, y: y + 34, w, h: h - 34, fundo: o.fundoCorpo ?? "#f8f0fc", cor, aspereza: 0.8 }
      ],
      x, y, w, h, cx: x + w / 2, topo: y, corpo: y + 34, base: y + h, dir: x + w
    };
  };

  // Componente UML (retângulo com o ícone de componente no canto)
  const componente = (x, y, w, h, texto, o = {}) => {
    const cor = o.cor ?? CORES.tracoAzul;
    const ix = x + w - 34, iy = y + 10;
    return {
      els: [
        { tipo: "ret", id: id("comp"), x, y, w, h, fundo: o.fundo ?? CORES.azul, cor, rotulo: { texto, tamanho: o.tamanho ?? 16 }, aspereza: 0.8 },
        { tipo: "ret", id: id("icone"), x: ix, y: iy, w: 20, h: 24, fundo: "#ffffff", cor, espessura: 1.5, aspereza: 0 },
        { tipo: "ret", id: id("icone"), x: ix - 6, y: iy + 4, w: 12, h: 5, fundo: "#ffffff", cor, espessura: 1.5, aspereza: 0 },
        { tipo: "ret", id: id("icone"), x: ix - 6, y: iy + 14, w: 12, h: 5, fundo: "#ffffff", cor, espessura: 1.5, aspereza: 0 }
      ],
      x, y, w, h, cx: x + w / 2, cy: y + h / 2, dir: x + w, base: y + h
    };
  };

  // Nota UML (amarela, com canto dobrado)
  const nota = (x, y, texto, o = {}) => {
    const tam = o.tamanho ?? 15;
    const m = medir(texto, tam);
    const w = o.w ?? m.largura + 36, h = m.altura + 24;
    return {
      els: [
        { tipo: "ret", id: id("nota"), x, y, w, h, fundo: CORES.amarelo, cor: "#e67700", espessura: 1.5 },
        { tipo: "linha", id: id("dobra"), pontos: [[x + w - 16, y], [x + w - 16, y + 16], [x + w, y + 16]], cor: "#e67700", espessura: 1.5 },
        { tipo: "texto", id: id("nota-txt"), x: x + 14, y: y + 12, texto, tamanho: tam }
      ],
      x, y, w, h, cx: x + w / 2, cy: y + h / 2, dir: x + w, base: y + h
    };
  };

  const seta = (pontos, o = {}) => ({ tipo: "seta", id: id("seta"), pontos, ...o });
  const linha = (pontos, o = {}) => ({ tipo: "linha", id: id("linha"), pontos, ...o });
  const texto = (x, y, t, o = {}) => ({ tipo: "texto", id: id("txt"), x, y, texto: t, tamanho: 15, ...o });

  return { id, titulo, ator, caso, classe, enumeracao, pacote, componente, nota, seta, linha, texto };
}

// Desloca uma lista de elementos (útil para abrir espaço para o título)
export function deslocar(els, dx, dy) {
  for (const e of els) {
    if (e.pontos) e.pontos = e.pontos.map(([x, y]) => [x + dx, y + dy]);
    else { e.x += dx; e.y += dy; }
    if (e.rotulo?.em) e.rotulo.em = [e.rotulo.em[0] + dx, e.rotulo.em[1] + dy];
  }
  return els;
}
