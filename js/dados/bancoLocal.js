// Modo demonstração: imita a interface do Supabase guardando as tabelas no localStorage.
// Serve para apresentar o sistema sem internet e no GitHub Pages sem um projeto Supabase configurado.
// Login e restrições aqui são simulados; a segurança real está no Supabase (RLS + triggers).
import { criarBaseDemo } from "./seedDemo.js";

const CHAVE = "unimatricula-banco-demo";
const CHAVE_SESSAO = "unimatricula-sessao-demo";

const UNICOS = {
  cursos: [["nome"]],
  disciplinas: [["codigo"]],
  curriculos: [["semestre"]],
  perfis: [["email"], ["matricula"]],
  ofertas: [["curriculo_id", "disciplina_id"]],
  matriculas: [["aluno_id", "oferta_id"]]
};

const PADROES = {
  curriculos: () => ({ status: "planejado" }),
  ofertas: () => ({ vagas: 60, status: "aberta", ocupadas_final: null }),
  matriculas: () => ({ status: "ativa", promovida: false, criada_em: new Date().toISOString() }),
  notificacoes_cobranca: () => ({ criada_em: new Date().toISOString() }),
  perfis: () => ({ criado_em: new Date().toISOString() })
};

let base = null;

function carregar() {
  if (base) return base;
  try { base = JSON.parse(localStorage.getItem(CHAVE)); } catch { base = null; }
  if (!base) {
    base = criarBaseDemo();
    salvar();
  }
  return base;
}

const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(base));
const copia = valor => structuredClone(valor);
const espera = () => new Promise(r => setTimeout(r, 120)); // simula a latência da rede
const mesmo = (a, b) => String(a) === String(b);

function erroBanco(mensagem, codigo) {
  const erro = new Error(mensagem);
  erro.codigo = codigo;
  return erro;
}

export function restaurar() {
  localStorage.removeItem(CHAVE);
  sessionStorage.removeItem(CHAVE_SESSAO);
  base = null;
}

function linhas(nome) {
  const db = carregar();
  if (!db[nome]) throw erroBanco(`Tabela "${nome}" não existe.`, "42P01");
  return db[nome];
}

function conferirUnicos(nome, registro) {
  for (const campos of UNICOS[nome] || []) {
    if (campos.some(c => registro[c] === null || registro[c] === undefined)) continue;
    const repetido = linhas(nome).some(outro => !mesmo(outro.id, registro.id) && campos.every(c => mesmo(outro[c], registro[c])));
    if (repetido) throw erroBanco("Já existe um registro com esses dados (valor que não pode se repetir).", "23505");
  }
}

export const auth = {
  async entrar(email, senha) {
    await espera();
    const conta = carregar().contas.find(c => c.email === email.trim().toLowerCase());
    if (!conta || conta.senha !== senha) throw new Error("E-mail ou senha incorretos.");
    const sessao = { id: conta.id, email: conta.email };
    sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    return sessao;
  },
  async sair() {
    sessionStorage.removeItem(CHAVE_SESSAO);
  },
  async sessao() {
    try { return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO)); } catch { return null; }
  },
  async criarConta(email, senha) {
    await espera();
    const contas = carregar().contas;
    const emailNormal = email.trim().toLowerCase();
    if (contas.some(c => c.email === emailNormal)) throw new Error("Este e-mail já está cadastrado.");
    if (String(senha).length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
    const id = crypto.randomUUID();
    contas.push({ id, email: emailNormal, senha });
    salvar();
    return id;
  }
};

export function tabela(nome) {
  return {
    async listar({ filtro = {}, ordem = null } = {}) {
      await espera();
      let itens = linhas(nome).filter(item => Object.entries(filtro).every(([campo, valor]) =>
        Array.isArray(valor) ? valor.some(v => mesmo(v, item[campo])) : mesmo(item[campo], valor)));
      const [campo, sentido] = Array.isArray(ordem) ? ordem : [ordem, "asc"];
      if (campo) {
        const sinal = sentido === "desc" ? -1 : 1;
        itens = [...itens].sort((a, b) => String(a[campo] ?? "").localeCompare(String(b[campo] ?? ""), "pt-BR", { numeric: true }) * sinal);
      }
      return copia(itens);
    },
    async buscar(id) {
      await espera();
      return copia(linhas(nome).find(item => mesmo(item.id, id)) ?? null);
    },
    async inserir(dados) {
      await espera();
      const lista = linhas(nome);
      const id = dados.id ?? Math.max(0, ...lista.map(item => Number(item.id) || 0)) + 1;
      const novo = { ...PADROES[nome]?.(), ...dados, id };
      conferirUnicos(nome, novo);
      lista.push(novo);
      salvar();
      return copia(novo);
    },
    async atualizar(id, dados) {
      await espera();
      const lista = linhas(nome);
      const indice = lista.findIndex(item => mesmo(item.id, id));
      if (indice < 0) throw new Error("Registro não encontrado ou sem permissão para alterar.");
      const alterado = { ...lista[indice], ...dados, id: lista[indice].id };
      conferirUnicos(nome, alterado);
      lista[indice] = alterado;
      salvar();
      return copia(alterado);
    },
    async remover(id) {
      await espera();
      const lista = linhas(nome);
      const indice = lista.findIndex(item => mesmo(item.id, id));
      if (indice < 0) throw new Error("Registro não encontrado ou sem permissão para excluir.");
      lista.splice(indice, 1);
      salvar();
    }
  };
}

const hoje = () => new Date().toLocaleDateString("sv-SE");

// Disciplinas e créditos que a notificação leva (o trigger preencher_notificacao faz o mesmo no banco)
function itensCobranca(alunoId, curriculoId) {
  const ofertas = linhas("ofertas").filter(o => mesmo(o.curriculo_id, curriculoId));
  return linhas("matriculas")
    .filter(m => mesmo(m.aluno_id, alunoId) && m.status === "ativa" && ofertas.some(o => mesmo(o.id, m.oferta_id)))
    .map(m => {
      const oferta = ofertas.find(o => mesmo(o.id, m.oferta_id));
      const d = linhas("disciplinas").find(x => mesmo(x.id, oferta.disciplina_id));
      return { codigo: d.codigo, nome: d.nome, creditos: Number(d.creditos), tipo: m.tipo };
    })
    .sort((a, b) => a.codigo.localeCompare(b.codigo));
}

// Mesmas funções do supabase/02_funcoes.sql
const FUNCOES = {
  // Encerramento do período (mesmos passos da função encerrar_periodo do banco)
  encerrar_periodo({ p_curriculo }) {
    const curriculo = linhas("curriculos").find(c => mesmo(c.id, p_curriculo));
    if (!curriculo || curriculo.status !== "aberto") throw new Error("Só é possível encerrar um período aberto.");
    curriculo.status = "encerrado";
    const fim = hoje() < curriculo.inicio_matricula ? curriculo.inicio_matricula : hoje();
    if (fim < curriculo.fim_matricula) curriculo.fim_matricula = fim;

    const ofertas = linhas("ofertas").filter(o => mesmo(o.curriculo_id, p_curriculo));
    const matriculas = linhas("matriculas").filter(m => ofertas.some(o => mesmo(o.id, m.oferta_id)));
    for (const o of ofertas) {
      o.ocupadas_final = matriculas.filter(m => mesmo(m.oferta_id, o.id) && m.status === "ativa").length;
      o.status = o.ocupadas_final >= 3 ? "ativa" : "cancelada";
    }
    const perdidas = new Map();
    for (const m of matriculas) {
      const oferta = ofertas.find(o => mesmo(o.id, m.oferta_id));
      if (oferta.status === "cancelada" && m.status === "ativa") {
        m.status = "cancelada";
        if (m.tipo === "obrigatoria") perdidas.set(m.aluno_id, (perdidas.get(m.aluno_id) || 0) + 1);
      }
    }
    let promovidas = 0;
    for (const [alunoId, qtd] of perdidas) {
      matriculas.filter(m => mesmo(m.aluno_id, alunoId) && m.status === "ativa" && m.tipo === "optativa")
        .sort((a, b) => Number(a.id) - Number(b.id)).slice(0, qtd)
        .forEach(m => { m.tipo = "obrigatoria"; m.promovida = true; promovidas++; });
    }
    const alunos = [...new Set(matriculas.map(m => String(m.aluno_id)))];
    const notificacoes = linhas("notificacoes_cobranca");
    for (const alunoId of alunos) {
      const itens = itensCobranca(alunoId, p_curriculo);
      notificacoes.push({
        id: Math.max(0, ...notificacoes.map(n => Number(n.id) || 0)) + 1, aluno_id: alunoId, curriculo_id: curriculo.id,
        tipo: "fechamento", total_creditos: itens.reduce((s, i) => s + i.creditos, 0), disciplinas: itens, criada_em: new Date().toISOString()
      });
    }
    salvar();
    return {
      ativas: ofertas.filter(o => o.status === "ativa").length,
      canceladas: ofertas.filter(o => o.status === "cancelada").length,
      promovidas, notificadas: alunos.length
    };
  },
  vagas_ocupadas() {
    const contagem = new Map();
    for (const m of linhas("matriculas")) {
      if (m.status === "ativa") contagem.set(m.oferta_id, (contagem.get(m.oferta_id) || 0) + 1);
    }
    return [...contagem].map(([oferta_id, ocupadas]) => ({ oferta_id, ocupadas }));
  }
};

export async function rpc(nome, argumentos = {}) {
  await espera();
  if (!FUNCOES[nome]) throw new Error(`Função "${nome}" não existe.`);
  return copia(FUNCOES[nome](argumentos));
}
