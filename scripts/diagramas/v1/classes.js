// Diagrama de classes: atributos = colunas do Supabase; métodos = métodos de js/gestao
import { criarUml, CORES } from "../uml.js";

const est = t => ({ texto: t, estatico: true });

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Classes (${versao})`, "Atributos = colunas das tabelas do Supabase · Métodos = métodos dos módulos em js/gestao · sublinhado = estático")];
  const add = c => { els.push(...c.els); return c; };

  const AZUL = { fundo: CORES.azul, cor: CORES.tracoAzul };
  const VERDE = { fundo: CORES.verde, cor: CORES.tracoVerde };
  const ROXO = { fundo: CORES.roxo, cor: CORES.tracoRoxo };
  const LARANJA = { fundo: CORES.laranja, cor: CORES.tracoLaranja };

  const defs = {
    usuario: { nome: "Usuario", estereotipo: "«abstract» · tabela perfis", ...ROXO,
      atributos: ["+ nome : string", "+ email : string", "+ papel : Papel", "+ matricula : string", "+ curso_id : int"],
      metodos: [est("+ criar(dados) : Usuario"), est("+ cadastrar(dados, senha) : Usuario"), "+ validar() : void"] },
    curso: { nome: "Curso", estereotipo: "tabela cursos", ...AZUL,
      atributos: ["+ nome : string", "+ creditos : int"],
      metodos: ["+ disciplinas() : Disciplina[]", "+ validar() : void", "+ excluir() : void"] },
    disciplina: { nome: "Disciplina", estereotipo: "tabela disciplinas", ...AZUL,
      atributos: ["+ codigo : string", "+ nome : string", "+ creditos : int", "+ curso_id : int"],
      metodos: ["+ validar() : void", "+ excluir() : void"] },
    oferta: { nome: "Oferta", estereotipo: "tabela ofertas", ...AZUL,
      atributos: [est("+ MAX_VAGAS : int = 60"), est("+ MIN_ALUNOS : int = 3"), "+ curriculo_id : int", "+ disciplina_id : int", "+ professor_id : uuid", "+ vagas : int = 60", "+ status : StatusOferta", "+ /ocupadas : int"],
      metodos: ["+ vagasDisponiveis() : int", "+ estaLotada() : boolean", "+ aceitaMatriculas() : boolean", "+ atingiuMinimo() : boolean", "+ alunos() : Aluno[]", "+ validar() : void", "+ excluir() : void"] },
    matricula: { nome: "Matricula", estereotipo: "tabela matriculas", ...AZUL,
      atributos: [est("+ LIMITES = { obrigatoria: 4, optativa: 2 }"), "+ aluno_id : uuid", "+ oferta_id : int", "+ tipo : TipoMatricula", "+ status : StatusMatricula", "+ criada_em : datetime"],
      metodos: [est("+ doAluno(alunoId, curriculoId) : Matricula[]"), est("+ contar(matriculas, tipo) : int"), est("+ matricular(aluno, oferta, tipo, curriculo) : Matricula"), "+ cancelar(curriculo) : Matricula"] },
    curriculo: { nome: "Curriculo", estereotipo: "tabela curriculos", ...AZUL,
      atributos: ["+ semestre : string", "+ inicio_matricula : date", "+ fim_matricula : date", "+ status : StatusCurriculo"],
      metodos: [est("+ atual() : Curriculo"), "+ periodoAberto(data) : boolean", "+ situacao(data) : string", "+ ofertas() : Oferta[]", "+ abrirPeriodo() : Curriculo", "+ encerrarPeriodo() : Resultado", "+ validar() : void", "+ excluir() : void"] },
    notificacao: { nome: "NotificacaoCobranca", estereotipo: "tabela notificacoes_cobranca", ...LARANJA,
      atributos: ["+ aluno_id : uuid", "+ curriculo_id : int", "+ tipo : TipoNotificacao", "+ total_creditos : int", "+ disciplinas : json", "+ criada_em : datetime"],
      metodos: [est("+ listar(opcoes) : NotificacaoCobranca[]")] }
  };

  // Linha 1: Registro
  const registro = add(u.classe(0, 110, { nome: "Registro", estereotipo: "«abstract»", fundo: CORES.cinza, cor: CORES.tracoSuave,
    atributos: ["# id : int | uuid", est("+ TABELA : string"), est("+ CAMPOS : string[]")],
    metodos: [est("+ listar(opcoes) : Registro[]"), est("+ buscar(id) : Registro"), "+ dados() : object", "+ validar() : void", "+ salvar() : Registro", "+ excluir() : void"] }));

  // Linha 2: entidades persistidas
  const Y2 = 520, GAP = 95;
  const ordem = ["usuario", "curso", "disciplina", "oferta", "matricula", "curriculo", "notificacao"];
  const c = {};
  let x = 40;
  for (const k of ordem) { c[k] = add(u.classe(x, Y2, defs[k])); x += c[k].w + GAP; }
  const larguraTotal = x - GAP;
  // centraliza o Registro sobre a linha 2
  const dxReg = (40 + larguraTotal) / 2 - registro.w / 2 - registro.x;
  for (const e of registro.els) { if (e.pontos) e.pontos = e.pontos.map(([a, b]) => [a + dxReg, b]); else e.x += dxReg; }
  registro.x += dxReg; registro.cx += dxReg;

  // Generalização Registro ← entidades (barramento)
  const bus = Y2 - 50;
  for (const k of ordem) els.push(u.linha([[c[k].cx, Y2], [c[k].cx, bus]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.linha([[c.usuario.cx, bus], [c.notificacao.cx, bus]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.seta([[registro.cx, bus], [registro.cx, registro.base]], { fim: "triangle_outline", cor: CORES.tracoSuave, espessura: 1.5 }));

  // Associações entre vizinhos (linha 2)
  const multi = (x, y, t) => els.push(u.texto(x, y, t, { tamanho: 15, cor: "#343a40" }));
  const vizinhos = (a, b, ya, ma, mb, nome, o = {}) => {
    els.push(u.linha([[a.dir, ya], [b.x, ya]], { cor: CORES.traco, espessura: 1.5 }));
    if (o.composicao) els.push({ tipo: "losango", id: u.id("comp"), x: a.dir, y: ya - 8, w: 26, h: 16, fundo: "#1e1e1e", cor: "#1e1e1e", aspereza: 0 });
    multi(a.dir + (o.composicao ? 30 : 6), ya - 24, ma);
    els.push(u.texto(b.x - 6, ya - 24, mb, { tamanho: 15, cor: "#343a40", alinhar: "right" }));
    if (nome) els.push(u.texto((a.dir + b.x) / 2, ya + 6, nome, { tamanho: 14, cor: "#495057", alinhar: "center" }));
  };
  vizinhos(c.curso, c.disciplina, Y2 + 80, "1", "1..*", "possui", { composicao: true });
  vizinhos(c.disciplina, c.oferta, Y2 + 80, "1", "0..*", "é ofertada");
  vizinhos(c.oferta, c.matricula, Y2 + 80, "1", "0..60", "recebe");
  vizinhos(c.curriculo, c.notificacao, Y2 + 80, "1", "0..*", "refere-se");

  // Linha 3: especializações de Usuario, enumerações e o sistema externo
  const baseLinha2 = Math.max(...ordem.map(k => c[k].base));
  const canal = baseLinha2 + 50; // faixa onde passam as associações longas
  const Y3 = canal + 6 * 30 + 90;
  const aluno = add(u.classe(40, Y3, { nome: "Aluno", estereotipo: "papel = aluno", ...ROXO, atributos: [],
    metodos: ["+ minhasMatriculas(curriculo) : Matricula[]", "+ matricular(oferta, tipo, curriculo) : Matricula", "+ cancelarMatricula(matricula, curriculo) : Matricula", "+ confirmarInscricao(curriculo) : NotificacaoCobranca", "+ validar() : void", "+ excluir() : void"] }));
  const professor = add(u.classe(aluno.dir + 70, Y3, { nome: "Professor", estereotipo: "papel = professor", ...VERDE, atributos: [],
    metodos: ["+ ofertas() : Oferta[]", "+ alunosDaOferta(oferta) : Aluno[]", "+ validar() : void", "+ excluir() : void"] }));
  const secretaria = add(u.classe(professor.dir + 70, Y3, { nome: "Secretaria", estereotipo: "papel = secretaria", ...ROXO, atributos: [],
    metodos: ["+ gerarCurriculo(dados) : Curriculo", "+ abrirPeriodo(curriculo) : Curriculo", "+ encerrarPeriodo(curriculo) : Resultado", "+ validar() : void"] }));
  const sistema = add(u.classe(c.notificacao.x, Y3 + 40, { nome: "SistemaCobrancas", estereotipo: "«sistema externo, simulado»", ...LARANJA, atributos: [],
    metodos: [est("+ itensDoSemestre(aluno, curriculo) : Item[]"), est("+ ultimaNotificacao(aluno, curriculo)"), est("+ situacao(aluno, curriculo) : Situacao"), est("+ notificar(aluno, curriculo) : NotificacaoCobranca")] }));

  // Generalização Usuario ← Aluno, Professor, Secretaria
  const bus2 = Y3 - 40;
  for (const s of [aluno, professor, secretaria]) els.push(u.linha([[s.cx, Y3], [s.cx, bus2]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.linha([[Math.min(aluno.cx, c.usuario.cx), bus2], [secretaria.cx, bus2]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.seta([[c.usuario.cx, bus2], [c.usuario.cx, c.usuario.base]], { fim: "triangle_outline", cor: CORES.tracoSuave, espessura: 1.5 }));

  // Enumerações
  const enums = [
    ["Papel", ["secretaria", "aluno", "professor"]],
    ["StatusCurriculo", ["planejado", "aberto", "encerrado"]],
    ["StatusOferta", ["aberta", "ativa", "cancelada"]],
    ["TipoMatricula", ["obrigatoria", "optativa"]],
    ["StatusMatricula", ["ativa", "cancelada"]],
    ["TipoNotificacao", ["inscricao", "atualizacao"]]
  ];
  let ex = secretaria.dir + 110, ey = Y3 + 40, alturaLinha = 0, col = 0;
  for (const [nome, valores] of enums) {
    const e = add(u.enumeracao(ex, ey, nome, valores));
    alturaLinha = Math.max(alturaLinha, e.h);
    ex = e.dir + 40;
    if (++col === 3) { col = 0; ex = secretaria.dir + 110; ey += alturaLinha + 40; alturaLinha = 0; }
  }

  // Associações longas pelo canal entre as linhas 2 e 3
  const via = (k, de, para, mDe, mPara, nome, o = {}) => {
    const yy = canal + k * 30;
    els.push(u.linha([[de[0], de[1]], [de[0], yy], [para[0], yy], [para[0], para[1]]], { cor: o.cor ?? CORES.traco, espessura: 1.5, tracejado: o.tracejado }));
    if (o.seta) els.push(u.seta([[para[0], para[1] + 22], [para[0], para[1]]], { cor: o.cor ?? CORES.traco, espessura: 1.5 }));
    if (mDe) multi(de[0] + 6, de[1] + (de[1] > yy ? -24 : 4), mDe);
    if (mPara) multi(para[0] + 6, para[1] + (para[1] > yy ? -24 : 4), mPara);
    if (nome) els.push(u.texto(o.xNome ?? (de[0] + para[0]) / 2, yy - 20, nome, { tamanho: 14, cor: "#495057", alinhar: "center" }));
  };
  const em = (cls, fracao) => cls.x + cls.w * fracao;
  via(0, [em(c.oferta, 0.7), c.oferta.base], [em(c.curriculo, 0.3), c.curriculo.base], "0..*", "", "compõe o currículo", { xNome: (c.matricula.dir + c.curriculo.x) / 2 });
  multi(em(c.curriculo, 0.3) + 14, c.curriculo.base + 26, "1");
  els.push({ tipo: "losango", id: u.id("comp"), x: em(c.curriculo, 0.3) - 8, y: c.curriculo.base, w: 16, h: 26, fundo: "#1e1e1e", cor: "#1e1e1e", aspereza: 0 });
  via(1, [em(aluno, 0.2), Y3], [em(c.curso, 0.5), c.curso.base], "0..*", "1", "cursa", { xNome: em(c.curso, 0.5) - 60 });
  via(2, [em(aluno, 0.4), Y3], [em(c.matricula, 0.5), c.matricula.base], "1", "0..6 por semestre", "faz", { xNome: em(c.disciplina, 0.5) });
  via(3, [em(professor, 0.5), Y3], [em(c.oferta, 0.3), c.oferta.base], "1", "0..*", "leciona");
  via(4, [em(aluno, 0.8), Y3], [em(c.notificacao, 0.3), c.notificacao.base], "1", "0..*", "é cobrado por", { xNome: em(c.curriculo, 0.5) });
  via(5, [em(secretaria, 0.5), Y3], [em(c.curriculo, 0.7), c.curriculo.base], "", "", "«gera / abre / encerra»", { tracejado: true, seta: true, cor: CORES.tracoRoxo, xNome: em(c.matricula, 0.5) });

  // SistemaCobrancas cria NotificacaoCobranca (dependência)
  els.push(u.seta([[em(c.notificacao, 0.75), sistema.y], [em(c.notificacao, 0.75), c.notificacao.base]], { tracejado: true, espessura: 1.5, cor: CORES.tracoLaranja, rotulo: { texto: "«cria»", em: [em(c.notificacao, 0.75) + 40, (sistema.y + c.notificacao.base) / 2], tamanho: 14 } }));

  return els;
}
