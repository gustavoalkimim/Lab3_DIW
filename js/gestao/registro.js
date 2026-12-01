import { tabela } from "../dados/banco.js";

export const hoje = () => new Date().toLocaleDateString("sv-SE");

export class Registro {
  static TABELA = "";
  static CAMPOS = [];
  static MENSAGEM_DUPLICADO = "";

  constructor(dados = {}) {
    this.id = dados.id ?? null;
    Object.defineProperty(this, "original", { value: { ...dados }, writable: true, enumerable: false });
  }

  static get tabela() {
    return tabela(this.TABELA);
  }

  static async listar(opcoes = {}) {
    const linhas = await this.tabela.listar(opcoes);
    return linhas.map(linha => new this(linha));
  }

  static async buscar(id) {
    const linha = await this.tabela.buscar(id);
    return linha ? new this(linha) : null;
  }

  dados() {
    return Object.fromEntries(this.constructor.CAMPOS.map(campo => [campo, this[campo] ?? null]));
  }

  validar() { }

  async salvar() {
    this.validar();
    let salvo;
    try {
      salvo = this.id === null
        ? await this.constructor.tabela.inserir(this.dados())
        : await this.constructor.tabela.atualizar(this.id, this.dados());
    } catch (erro) {
      if (erro.codigo === "23505" && this.constructor.MENSAGEM_DUPLICADO) throw new Error(this.constructor.MENSAGEM_DUPLICADO);
      throw erro;
    }
    Object.assign(this, salvo);
    this.original = { ...salvo };
    return this;
  }

  async excluir() {
    await this.constructor.tabela.remover(this.id);
  }
}

export function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

export const texto = valor => String(valor ?? "").trim();
