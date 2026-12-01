import { Registro, exigir, texto } from "./registro.js";
import { auth, tabela } from "../dados/banco.js";
import { Matricula } from "./matriculas.js";
import { Oferta } from "./ofertas.js";
import { Curriculo } from "./curriculos.js";
import { SistemaCobrancas } from "./cobrancas.js";

export const PAPEIS = { secretaria: "Secretaria", aluno: "Aluno", professor: "Professor" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Usuário do sistema (tabela perfis). O login e a senha ficam no Supabase Auth.
export class Usuario extends Registro {
  static TABELA = "perfis";
  static CAMPOS = ["nome", "email", "papel", "matricula", "curso_id"];
  static MENSAGEM_DUPLICADO = "Já existe um usuário com esse e-mail ou matrícula.";
  static PAPEL = null;

  constructor(dados = {}) {
    super(dados);
    this.nome = dados.nome ?? "";
    this.email = dados.email ?? "";
    this.papel = dados.papel ?? this.constructor.PAPEL;
    this.matricula = dados.matricula ?? null;
    this.curso_id = dados.curso_id ?? null;
  }

  // Cria o objeto da subclasse certa a partir do papel
  static criar(dados) {
    const Classe = { aluno: Aluno, professor: Professor, secretaria: Secretaria }[dados?.papel];
    exigir(Classe, "Papel de usuário inválido.");
    return new Classe(dados);
  }

  static listar(opcoes = {}) {
    const filtro = this.PAPEL ? { papel: this.PAPEL, ...opcoes.filtro } : opcoes.filtro;
    return super.listar({ ordem: "nome", ...opcoes, filtro });
  }

  static async buscar(id) {
    const linha = await tabela(Usuario.TABELA).buscar(id);
    return linha ? Usuario.criar(linha) : null;
  }

  // Cadastro feito pela secretaria: cria a conta no Supabase Auth e depois o perfil
  static async cadastrar(dados, senha) {
    const usuario = Usuario.criar(dados);
    usuario.validar();
    exigir(String(senha || "").length >= 6, "A senha inicial precisa ter pelo menos 6 caracteres.");
    const id = await auth.criarConta(usuario.email, senha);
    try {
      return Usuario.criar(await tabela(Usuario.TABELA).inserir({ id, ...usuario.dados() }));
    } catch (erro) {
      throw new Error(`A conta de login foi criada, mas o perfil não foi salvo: ${erro.message}`);
    }
  }

  validar() {
    this.nome = texto(this.nome);
    this.email = texto(this.email).toLowerCase();
    exigir(this.nome.length >= 3, "Informe o nome completo (mínimo de 3 letras).");
    exigir(EMAIL.test(this.email), "Informe um e-mail válido.");
    exigir(PAPEIS[this.papel], "Papel de usuário inválido.");
  }

  get descricaoPapel() {
    return PAPEIS[this.papel];
  }
}

export class Aluno extends Usuario {
  static PAPEL = "aluno";

  validar() {
    super.validar();
    this.matricula = texto(this.matricula);
    this.curso_id = Number(this.curso_id) || null;
    exigir(/^\d{4,12}$/.test(this.matricula), "A matrícula do aluno deve ter de 4 a 12 dígitos.");
    exigir(this.curso_id, "Escolha o curso do aluno.");
  }

  async salvar() {
    this.validar();
    if (this.id !== null && Number(this.original.curso_id) !== this.curso_id) {
      const matriculas = await tabela("matriculas").listar({ filtro: { aluno_id: this.id, status: "ativa" } });
      exigir(!matriculas.length, "O aluno tem matrículas ativas: cancele-as antes de trocar o curso.");
    }
    return super.salvar();
  }

  minhasMatriculas(curriculo) {
    return Matricula.doAluno(this.id, curriculo.id);
  }

  matricular(oferta, tipo, curriculo) {
    return Matricula.matricular(this, oferta, tipo, curriculo);
  }

  cancelarMatricula(matricula, curriculo) {
    return matricula.cancelar(curriculo);
  }

  // Após se inscrever, o Sistema de Cobranças é notificado
  confirmarInscricao(curriculo) {
    return SistemaCobrancas.notificar(this, curriculo);
  }

  async excluir() {
    const matriculas = await tabela("matriculas").listar({ filtro: { aluno_id: this.id } });
    exigir(!matriculas.length, "O aluno tem matrículas registradas e não pode ser excluído.");
    await super.excluir();
  }
}

export class Professor extends Usuario {
  static PAPEL = "professor";

  validar() {
    super.validar();
    this.matricula = null;
    this.curso_id = null;
  }

  ofertas() {
    return Oferta.listar({ filtro: { professor_id: this.id } });
  }

  // Alunos matriculados em uma disciplina que o professor leciona
  alunosDaOferta(oferta) {
    exigir(String(oferta.professor_id) === String(this.id), "Esta disciplina é de outro professor.");
    return oferta.alunos();
  }

  async excluir() {
    const ofertas = await tabela("ofertas").listar({ filtro: { professor_id: this.id } });
    exigir(!ofertas.length, "O professor está ligado a disciplinas ofertadas e não pode ser excluído.");
    await super.excluir();
  }
}

export class Secretaria extends Usuario {
  static PAPEL = "secretaria";

  validar() {
    super.validar();
    this.matricula = null;
    this.curso_id = null;
  }

  gerarCurriculo(dados) {
    return new Curriculo(dados).salvar();
  }

  abrirPeriodo(curriculo) {
    return curriculo.abrirPeriodo();
  }

  encerrarPeriodo(curriculo) {
    return curriculo.encerrarPeriodo();
  }
}
