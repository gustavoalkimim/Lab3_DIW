// Diagrama de casos de uso v2 (corrigido após a revisão)
import { criarUml, CORES, deslocar } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const cabecalho = u.titulo(40, 20, `Diagrama de Casos de Uso (${versao})`, "SIGMA · Sistema de Matrículas");
  const els = [];

  // Fronteira do sistema
  const SX = 330, SY = 190, SW = 960, SH = 1120;
  els.push({ tipo: "ret", id: "sistema", x: SX, y: SY, w: SW, h: SH, fundo: "#f8f9fa", cor: CORES.tracoSuave, redondo: true, espessura: 2 });
  els.push(u.texto(SX + 20, SY + 14, "SIGMA", { tamanho: 22 }));

  // Atores
  const usuario = u.ator(810, 20, "Usuário");
  const secretaria = u.ator(170, 640, "Secretaria", { fundo: CORES.roxo });
  const professor = u.ator(170, 1170, "Professor", { fundo: CORES.verde });
  const aluno = u.ator(1440, 440, "Aluno", { fundo: CORES.azul });
  const cobrancas = u.ator(1440, 1000, "Sistema de Cobranças", { fundo: CORES.laranja, estereotipo: "«sistema externo»" });
  for (const a of [usuario, secretaria, professor, aluno, cobrancas]) els.push(...a.els);

  const C1 = 480, C2 = 810, C3 = 1140, W = 270;
  const caso = (cx, cy, texto, o = {}) => { const c = u.caso(cx, cy, texto, { w: W, ...o }); els.push(...c.els); return c; };
  const login = caso(C2, 255, "Fazer login\n(e-mail e senha)", { fundo: CORES.cinza, cor: CORES.tracoSuave });

  // Secretaria
  const roxo = { fundo: CORES.roxo, cor: CORES.tracoRoxo };
  const textosSec = ["Manter cursos", "Manter disciplinas", "Manter alunos", "Manter professores", "Manter contas\nda secretaria",
    "Gerar currículo\ndo semestre", "Ofertar disciplina\nno currículo", "Editar datas\ndo período", "Abrir período\nde matrículas",
    "Encerrar período\nde matrículas", "Consultar notificações\nde cobrança"];
  const sec = textosSec.map((t, i) => caso(C1, 340 + i * 82, t, roxo));
  const encerrar = sec[9];
  const consultarTurma = caso(C1, 340 + 11 * 82, "Consultar alunos\nmatriculados por disciplina", { fundo: CORES.verde, cor: CORES.tracoVerde });

  // Incluídos pelo encerramento e pela confirmação
  const notificar = caso(C2, 900, "Notificar sistema\nde cobranças", { fundo: CORES.laranja, cor: CORES.tracoLaranja });
  const ativar = caso(C2, 1015, "Ativar ou cancelar\ndisciplinas (mín. 3)", roxo);
  const promover = caso(C2, 1135, "Promover optativa no lugar\nda obrigatória cancelada", roxo);

  // Aluno
  const azul = { fundo: CORES.azul, cor: CORES.tracoAzul };
  const ofertas = caso(C3, 360, "Consultar disciplinas\nofertadas e vagas", azul);
  const obrig = caso(C3, 455, "Matricular-se em\ndisciplina obrigatória", azul);
  const optat = caso(C3, 550, "Matricular-se em\ndisciplina optativa", azul);
  const cancelar = caso(C3, 640, "Cancelar matrícula", azul);
  const confirmar = caso(C3, 740, "Confirmar inscrição ou\natualizar cobrança", azul);
  const historico = caso(C3, 840, "Consultar histórico", azul);

  // Generalização dos atores
  const gen = { fim: "triangle_outline", cor: CORES.tracoSuave };
  els.push(u.seta([[secretaria.cx, secretaria.topo - 4], [secretaria.cx, 66], [usuario.esq - 6, 66]], gen));
  els.push(u.seta([[professor.esq - 6, professor.meio], [70, professor.meio], [70, 86], [usuario.esq - 6, 86]], gen));
  els.push(u.seta([[aluno.cx, aluno.topo - 4], [aluno.cx, 66], [usuario.dir + 6, 66]], gen));

  // Associações
  const assoc = (de, para, cor = CORES.tracoSuave) => els.push(u.linha([de, para], { cor, espessura: 1.5 }));
  assoc([usuario.cx, usuario.base - 4], [login.cx, login.topo]);
  for (const c of [...sec, consultarTurma]) assoc([secretaria.dir, secretaria.meio], [c.esq, c.cy], CORES.tracoRoxo);
  assoc([professor.dir, professor.meio], [consultarTurma.esq, consultarTurma.cy], CORES.tracoVerde);
  for (const c of [ofertas, obrig, optat, cancelar, confirmar, historico]) assoc([aluno.esq, aluno.meio], [c.dir, c.cy], CORES.tracoAzul);
  assoc([notificar.dir, notificar.cy + 10], [cobrancas.esq, cobrancas.meio], CORES.tracoLaranja);

  // «include» (tracejado, do caso base para o incluído)
  const inc = (pontos, em) => els.push(u.seta(pontos, { tracejado: true, cor: CORES.traco, espessura: 1.5, rotulo: { texto: "«include»", em, tamanho: 14 } }));
  inc([[encerrar.dir - 6, encerrar.cy - 14], [notificar.esq + 20, notificar.base - 8]], [(encerrar.dir + notificar.esq) / 2 + 20, (encerrar.cy + notificar.base) / 2 - 16]);
  inc([[encerrar.dir, encerrar.cy], [ativar.esq, ativar.cy]], [(encerrar.dir + ativar.esq) / 2 + 6, (encerrar.cy + ativar.cy) / 2 + 10]);
  inc([[encerrar.dir - 6, encerrar.cy + 16], [promover.esq + 10, promover.cy - 6]], [(encerrar.dir + promover.esq) / 2 - 10, promover.cy + 34]);
  inc([[confirmar.esq + 30, confirmar.base - 6], [notificar.dir - 20, notificar.topo + 8]], [(confirmar.esq + notificar.dir) / 2 + 10, (confirmar.base + notificar.topo) / 2]);

  // Regras do enunciado
  const regras = u.nota(C2 - 150, 330, "Regras do período de matrículas:\n• até 4 obrigatórias (1ª opção)\n   + 2 optativas (alternativas) por semestre\n• no máximo 60 alunos por disciplina\n• matricular e cancelar só no período\n• disciplina só ocorre com ≥ 3 alunos\n• a cobrança é enviada ao confirmar\n   e no fechamento do período", { tamanho: 15 });
  els.push(...regras.els);

  return [...cabecalho, ...deslocar(els, 0, 110)];
}
