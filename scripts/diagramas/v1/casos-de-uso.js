// Diagrama de casos de uso
import { criarUml, CORES, deslocar } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const cabecalho = u.titulo(40, 20, `Diagrama de Casos de Uso (${versao})`, "UniMatrícula · Sistema de Matrículas");
  const els = [];

  // Fronteira do sistema
  const SX = 330, SY = 190, SW = 960, SH = 1030;
  els.push({ tipo: "ret", id: "sistema", x: SX, y: SY, w: SW, h: SH, fundo: "#f8f9fa", cor: CORES.tracoSuave, redondo: true, espessura: 2 });
  els.push(u.texto(SX + 20, SY + 14, "UniMatrícula", { tamanho: 22 }));

  // Atores
  const usuario = u.ator(810, 20, "Usuário");
  const secretaria = u.ator(170, 470, "Secretaria", { fundo: CORES.roxo });
  const professor = u.ator(170, 1060, "Professor", { fundo: CORES.verde });
  const aluno = u.ator(1440, 420, "Aluno", { fundo: CORES.azul });
  const cobrancas = u.ator(1440, 800, "Sistema de Cobranças", { fundo: CORES.laranja, estereotipo: "«sistema externo»" });
  for (const a of [usuario, secretaria, professor, aluno, cobrancas]) els.push(...a.els);

  // Casos de uso
  const C1 = 480, C2 = 810, C3 = 1140, W = 270;
  const caso = (cx, cy, texto, o = {}) => { const c = u.caso(cx, cy, texto, { w: W, ...o }); els.push(...c.els); return c; };
  const login = caso(C2, 255, "Fazer login\n(e-mail e senha)", { fundo: CORES.cinza, cor: CORES.tracoSuave });
  const sair = caso(C2 + 290, 255, "Sair", { w: 150, fundo: CORES.cinza, cor: CORES.tracoSuave });

  const roxo = { fundo: CORES.roxo, cor: CORES.tracoRoxo };
  const cursos = caso(C1, 360, "Manter cursos", roxo);
  const disciplinas = caso(C1, 450, "Manter disciplinas", roxo);
  const alunos = caso(C1, 540, "Manter alunos", roxo);
  const professores = caso(C1, 630, "Manter professores", roxo);
  const gerar = caso(C1, 730, "Gerar currículo\ndo semestre", roxo);
  const abrir = caso(C1, 830, "Abrir período\nde matrículas", roxo);
  const encerrar = caso(C1, 930, "Encerrar período\nde matrículas", roxo);
  const cobrancasSec = caso(C1, 1040, "Consultar notificações\nde cobrança", roxo);

  const ofertar = caso(C2, 640, "Ofertar disciplina\nno currículo", roxo);
  const ativar = caso(C2, 930, "Ativar ou cancelar\ndisciplinas (mín. 3)", roxo);
  const consultarTurma = caso(C2, 1140, "Consultar alunos\nmatriculados por disciplina", { fundo: CORES.verde, cor: CORES.tracoVerde });

  const azul = { fundo: CORES.azul, cor: CORES.tracoAzul };
  const ofertas = caso(C3, 360, "Consultar disciplinas\nofertadas e vagas", azul);
  const obrig = caso(C3, 455, "Matricular-se em\ndisciplina obrigatória", azul);
  const optat = caso(C3, 550, "Matricular-se em\ndisciplina optativa", azul);
  const cancelar = caso(C3, 640, "Cancelar matrícula", azul);
  const confirmar = caso(C3, 730, "Confirmar inscrição\nno semestre", azul);
  const notificar = caso(C3, 860, "Notificar sistema\nde cobranças", { fundo: CORES.laranja, cor: CORES.tracoLaranja });
  const historico = caso(C3, 960, "Consultar histórico", azul);

  // Generalização dos atores (seta com triângulo vazado aponta para o ator geral)
  const gen = { fim: "triangle_outline", cor: CORES.tracoSuave };
  els.push(u.seta([[secretaria.cx, secretaria.topo - 4], [secretaria.cx, 66], [usuario.esq - 6, 66]], gen));
  els.push(u.seta([[professor.esq - 6, professor.meio], [70, professor.meio], [70, 86], [usuario.esq - 6, 86]], gen));
  els.push(u.seta([[aluno.cx, aluno.topo - 4], [aluno.cx, 66], [usuario.dir + 6, 66]], gen));

  // Associações ator — caso de uso
  const assoc = (de, para, cor = CORES.tracoSuave) => els.push(u.linha([de, para], { cor, espessura: 1.5 }));
  assoc([usuario.cx, usuario.base - 4], [login.cx, login.topo]);
  assoc([usuario.cx + 30, usuario.base - 20], [sair.cx - 20, sair.topo]);
  for (const c of [cursos, disciplinas, alunos, professores, gerar, abrir, encerrar, cobrancasSec]) assoc([secretaria.dir, secretaria.meio], [c.esq, c.cy], CORES.tracoRoxo);
  assoc([professor.dir, professor.meio + 20], [consultarTurma.esq, consultarTurma.cy], CORES.tracoVerde);
  for (const c of [ofertas, obrig, optat, cancelar, confirmar, historico]) assoc([aluno.esq, aluno.meio], [c.dir, c.cy], CORES.tracoAzul);
  assoc([notificar.dir, notificar.cy], [cobrancas.esq, cobrancas.meio], CORES.tracoLaranja);

  // «include» e «extend» (tracejado, seta aberta)
  const dep = (pontos, texto, em) => els.push(u.seta(pontos, { tracejado: true, cor: CORES.traco, espessura: 1.5, rotulo: { texto, em, tamanho: 14 } }));
  dep([[ofertar.esq, ofertar.cy + 10], [gerar.dir - 10, gerar.topo + 8]], "«extend»", [(ofertar.esq + gerar.dir) / 2 + 10, (ofertar.cy + gerar.topo) / 2 + 12]);
  dep([[encerrar.dir, encerrar.cy], [ativar.esq, ativar.cy]], "«include»", [(encerrar.dir + ativar.esq) / 2, encerrar.cy - 14]);
  dep([[confirmar.cx, confirmar.base], [notificar.cx, notificar.topo]], "«include»", [confirmar.cx + 48, (confirmar.base + notificar.topo) / 2]);

  // Regras do enunciado
  const regras = u.nota(C2 - 140, 330, "Regras do período de matrículas:\n• até 4 obrigatórias (1ª opção)\n   + 2 optativas por semestre\n• no máximo 60 alunos por disciplina\n• matricular e cancelar só no período\n• disciplina só ocorre com ≥ 3 alunos", { tamanho: 15 });
  els.push(...regras.els);

  return [...cabecalho, ...deslocar(els, 0, 110)];
}
