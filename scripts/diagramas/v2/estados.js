// Diagrama de estados v2 (corrigido após a revisão): guardas, estados finais e a promoção da optativa
import { criarUml, CORES } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Estados (${versao})`, "Ciclo de vida do currículo, da disciplina ofertada e da matrícula")];

  const estado = (x, y, nome, fundo = CORES.verde, cor = CORES.tracoVerde, w = 170) =>
    ({ tipo: "ret", id: u.id("estado"), x, y, w, h: 60, fundo, cor, redondo: true, rotulo: { texto: nome, tamanho: 19 } });
  const inicial = (x, y) => ({ tipo: "elipse", id: u.id("ini"), x, y, w: 24, h: 24, fundo: "#1e1e1e", cor: "#1e1e1e" });
  const final = (x, y) => [
    { tipo: "elipse", id: u.id("fim"), x, y, w: 30, h: 30, fundo: "transparent", cor: "#1e1e1e" },
    { tipo: "elipse", id: u.id("fim"), x: x + 7, y: y + 7, w: 16, h: 16, fundo: "#1e1e1e", cor: "#1e1e1e" }
  ];
  const zona = (y, h, nome, classe) => [
    { tipo: "ret", id: u.id("zona"), x: 30, y, w: 1500, h, fundo: CORES.zonaAzul, cor: "#bac8ff", espessura: 1, redondo: true, opacidade: 45 },
    { tipo: "texto", id: u.id("zona-nome"), x: 50, y: y + 12, texto: nome, tamanho: 22 },
    { tipo: "texto", id: u.id("zona-classe"), x: 50, y: y + 42, texto: classe, tamanho: 15, cor: "#495057" }
  ];

  // Currículo
  let y = 110;
  els.push(...zona(y, 300, "Currículo", "curriculos.status"));
  const yc = y + 130;
  els.push(inicial(80, yc - 12));
  els.push(estado(230, yc - 30, "planejado", CORES.cinza, CORES.tracoSuave));
  els.push(estado(700, yc - 30, "aberto", CORES.verde, CORES.tracoVerde));
  els.push(estado(1190, yc - 30, "encerrado", CORES.cinza, CORES.tracoSuave));
  els.push(...final(1450, yc - 15));
  els.push(...final(300, y + 240));
  els.push(u.seta([[104, yc], [230, yc]], { rotulo: { texto: "gerarCurriculo()", em: [150, yc - 30] } }));
  els.push(u.seta([[400, yc], [700, yc]], { rotulo: { texto: "abrirPeriodo()\n[tem disciplinas e nenhum\noutro período aberto]", em: [550, yc + 52], tamanho: 14 } }));
  els.push(u.seta([[870, yc], [1190, yc]], { rotulo: { texto: "encerrarPeriodo()\n[prazo terminou ou a secretaria\nantecipa o fim para hoje]", em: [1030, yc + 52], tamanho: 14 } }));
  els.push(u.seta([[1360, yc], [1450, yc]]));
  els.push(u.seta([[315, yc + 30], [315, y + 240]], { rotulo: { texto: "excluir()", em: [360, y + 222], tamanho: 14 } }));
  const nCur = u.nota(560, y + 18, "Enquanto aberto, a tela mostra situações derivadas da data:\n\"matrículas em breve\" (antes do início) e \"prazo terminou\" (depois do fim).", { tamanho: 14 });
  els.push(...nCur.els);

  // Oferta
  y = 440;
  els.push(...zona(y, 320, "Oferta (disciplina no semestre)", "ofertas.status"));
  const yo = y + 160;
  els.push(inicial(80, yo - 12));
  els.push(estado(230, yo - 30, "aberta", CORES.azul, CORES.tracoAzul));
  els.push({ tipo: "losango", id: u.id("escolha"), x: 640, y: yo - 30, w: 60, h: 60, fundo: "#ffffff", cor: "#1e1e1e" });
  els.push(estado(980, y + 60, "ativa", CORES.verde, CORES.tracoVerde));
  els.push(estado(980, y + 210, "cancelada", CORES.vermelho, "#e03131"));
  els.push(...final(1450, yo - 15));
  els.push(...final(300, y + 270));
  els.push(u.seta([[104, yo], [230, yo]], { rotulo: { texto: "adicionada ao\ncurrículo", em: [167, yo - 36], tamanho: 14 } }));
  els.push(u.seta([[400, yo], [640, yo]], { rotulo: { texto: "encerrarPeriodo()", em: [520, yo - 22], tamanho: 14 } }));
  els.push(u.seta([[670, yo - 30], [670, y + 90], [980, y + 90]], { rotulo: { texto: "[ocupadas ≥ 3]\n/ guarda ocupadas_final", em: [825, y + 90], tamanho: 14 } }));
  els.push(u.seta([[670, yo + 30], [670, y + 240], [980, y + 240]], { rotulo: { texto: "[ocupadas < 3] / cancela as\nmatrículas e guarda ocupadas_final", em: [825, y + 240], tamanho: 14 } }));
  els.push(u.seta([[1150, y + 90], [1465, y + 90], [1465, yo - 15]]));
  els.push(u.seta([[1150, y + 240], [1465, y + 240], [1465, yo + 15]]));
  els.push(u.seta([[315, yo + 30], [315, y + 270]], { rotulo: { texto: "retirar do currículo\n[sem matrículas]", em: [400, y + 248], tamanho: 14 } }));
  const n1 = u.nota(450, y + 15, "\"lotada\" não é um estado gravado:\né aberta com ocupadas = vagas (60)", { tamanho: 14 });
  els.push(...n1.els);

  // Matrícula
  y = 790;
  els.push(...zona(y, 330, "Matrícula", "matriculas.status (e tipo)"));
  const ym = y + 170;
  els.push(inicial(80, ym - 12));
  els.push(estado(330, ym - 30, "ativa", CORES.verde, CORES.tracoVerde));
  els.push(estado(980, ym - 30, "cancelada", CORES.cinza, CORES.tracoSuave));
  els.push(...final(1450, ym - 15));
  els.push(u.seta([[104, ym], [330, ym]], { rotulo: { texto: "matricular(tipo)\n[no período, oferta aberta,\ncom vaga, limite 4 + 2]", em: [215, ym + 58], tamanho: 14 } }));
  els.push(u.seta([[500, ym - 15], [980, ym - 15]], { rotulo: { texto: "cancelar() [no período] ou disciplina cancelada no encerramento", em: [740, ym - 42], tamanho: 14 } }));
  els.push(u.seta([[980, ym + 15], [500, ym + 15]], { rotulo: { texto: "matricular de novo [no período, oferta aberta, com vaga, limite 4 + 2]", em: [740, ym + 42], tamanho: 14 } }));
  els.push(u.seta([[1150, ym], [1450, ym]], { rotulo: { texto: "semestre encerrado", em: [1300, ym - 22], tamanho: 14 } }));
  els.push(u.seta([[415, ym + 30], [415, ym + 100], [1465, ym + 100], [1465, ym + 15]], { rotulo: { texto: "semestre encerrado (disciplina ativa)", em: [940, ym + 100], tamanho: 14 } }));
  // Autotransição: optativa promovida
  els.push(u.seta([[360, ym - 30], [360, ym - 80], [470, ym - 80], [470, ym - 30]], { rotulo: { texto: "encerrarPeriodo() [uma obrigatória do aluno foi cancelada]\n/ tipo := obrigatoria, promovida := true", em: [600, ym - 104], tamanho: 14 } }));

  return els;
}
