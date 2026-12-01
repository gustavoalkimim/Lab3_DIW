// Base do modo demonstração. Espelha supabase/04_seed.sql (mesmas pessoas, disciplinas e matrículas).
// Todos os dados são fictícios. Senha de todas as contas: senha123
const SENHA = "senha123";

const dia = deslocamento => {
  const d = new Date();
  d.setDate(d.getDate() + deslocamento);
  return d.toLocaleDateString("sv-SE");
};

export function criarBaseDemo() {
  const agora = new Date().toISOString();
  const cursos = [
    { id: 1, nome: "Engenharia de Software", creditos: 240 },
    { id: 2, nome: "Ciência da Computação", creditos: 240 }
  ];

  const disciplinas = [
    ["ES101", "Algoritmos e Estruturas de Dados", 4, 1],
    ["ES102", "Desenvolvimento de Interfaces Web", 4, 1],
    ["ES103", "Modelagem de Software", 4, 1],
    ["ES104", "Banco de Dados", 4, 1],
    ["ES105", "Cálculo I", 4, 1],
    ["ES106", "Arquitetura de Computadores", 4, 1],
    ["ES107", "Libras", 2, 1],
    ["ES108", "Empreendedorismo", 2, 1],
    ["CC101", "Matemática Discreta", 4, 2],
    ["CC102", "Programação Funcional", 4, 2]
  ].map(([codigo, nome, creditos, curso_id], i) => ({ id: i + 1, codigo, nome, creditos, curso_id }));
  const disc = codigo => disciplinas.find(d => d.codigo === codigo).id;

  const perfis = [];
  const contas = [];
  const pessoa = (id, email, nome, papel, matricula = null, curso_id = null) => {
    perfis.push({ id, nome, email, papel, matricula, curso_id, criado_em: agora });
    contas.push({ id, email, senha: SENHA });
    return id;
  };
  pessoa("u-secretaria", "secretaria@example.com", "Sônia Teixeira", "secretaria");
  pessoa("u-ana", "ana.ribeiro@example.com", "Ana Ribeiro", "professor");
  pessoa("u-bruno", "bruno.lima@example.com", "Bruno Lima", "professor");
  pessoa("u-carla", "carla.souza@example.com", "Carla Souza", "professor");
  pessoa("u-diego", "diego@example.com", "Diego Martins", "aluno", "2026001", 1);
  pessoa("u-elisa", "elisa@example.com", "Elisa Costa", "aluno", "2026002", 1);
  pessoa("u-fabio", "fabio@example.com", "Fábio Nunes", "aluno", "2026003", 1);
  pessoa("u-gabriela", "gabriela@example.com", "Gabriela Rocha", "aluno", "2026004", 1);
  pessoa("u-hugo", "hugo@example.com", "Hugo Almeida", "aluno", "2026005", 1);
  pessoa("u-iara", "iara@example.com", "Iara Mendes", "aluno", "2026101", 2);
  const ficticios = Array.from({ length: 59 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return pessoa(`u-ficticio${n}`, `ficticio${n}@example.com`, `Aluno Fictício ${n}`, "aluno", String(2026201 + i), 1);
  });

  const curriculos = [
    { id: 1, semestre: "2026/2", inicio_matricula: dia(-200), fim_matricula: dia(-185), status: "encerrado" },
    { id: 2, semestre: "2027/1", inicio_matricula: dia(-7), fim_matricula: dia(14), status: "aberto" }
  ];

  const ofertas = [
    [1, "ES105", "u-bruno", "ativa"],
    [1, "ES108", "u-carla", "cancelada"],
    [2, "ES101", "u-ana", "aberta"],
    [2, "ES102", "u-bruno", "aberta"],
    [2, "ES103", "u-carla", "aberta"],
    [2, "ES104", "u-ana", "aberta"],
    [2, "ES106", "u-carla", "aberta"],
    [2, "ES107", "u-bruno", "aberta"],
    [2, "ES108", "u-carla", "aberta"],
    [2, "CC101", "u-ana", "aberta"]
  ].map(([curriculo_id, codigo, professor_id, status], i) =>
    ({ id: i + 1, curriculo_id, disciplina_id: disc(codigo), professor_id, vagas: 60, status, ocupadas_final: null }));
  ofertas[0].ocupadas_final = 3; // 2026/2 ES105, encerrada com 3 alunos
  ofertas[1].ocupadas_final = 1; // 2026/2 ES108, cancelada com 1 aluno
  const oferta = (curriculoId, codigo) => ofertas.find(o => o.curriculo_id === curriculoId && o.disciplina_id === disc(codigo)).id;

  const matriculas = [];
  const matricular = (aluno_id, oferta_id, tipo, status = "ativa") =>
    matriculas.push({ id: matriculas.length + 1, aluno_id, oferta_id, tipo, status, promovida: false, criada_em: agora });
  matricular("u-diego", oferta(1, "ES105"), "obrigatoria");
  matricular("u-elisa", oferta(1, "ES105"), "obrigatoria");
  matricular("u-fabio", oferta(1, "ES105"), "obrigatoria");
  matricular("u-diego", oferta(1, "ES108"), "optativa", "cancelada");
  matricular("u-elisa", oferta(2, "ES102"), "obrigatoria");
  matricular("u-fabio", oferta(2, "ES102"), "obrigatoria");
  matricular("u-gabriela", oferta(2, "ES102"), "obrigatoria");
  matricular("u-elisa", oferta(2, "ES103"), "obrigatoria");
  matricular("u-hugo", oferta(2, "ES103"), "optativa");
  matricular("u-diego", oferta(2, "ES104"), "obrigatoria");
  matricular("u-iara", oferta(2, "CC101"), "obrigatoria");
  for (const id of ficticios) matricular(id, oferta(2, "ES101"), "obrigatoria");

  const calculo = [{ codigo: "ES105", nome: "Cálculo I", creditos: 4, tipo: "obrigatoria" }];
  const notificacoes_cobranca = [
    { id: 1, aluno_id: "u-diego", curriculo_id: 1, tipo: "inscricao", total_creditos: 6,
      disciplinas: [...calculo, { codigo: "ES108", nome: "Empreendedorismo", creditos: 2, tipo: "optativa" }],
      criada_em: new Date(dia(-190) + "T15:00:00").toISOString() },
    ...["u-diego", "u-elisa", "u-fabio"].map((aluno_id, i) => ({
      id: 2 + i, aluno_id, curriculo_id: 1, tipo: "fechamento", total_creditos: 4, disciplinas: calculo,
      criada_em: new Date(dia(-184) + "T09:00:00").toISOString()
    }))
  ];

  return { contas, cursos, perfis, disciplinas, curriculos, ofertas, matriculas, notificacoes_cobranca };
}
