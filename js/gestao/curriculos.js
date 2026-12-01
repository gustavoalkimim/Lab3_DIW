import { Registro, exigir, texto, hoje } from "./registro.js";
import { Oferta } from "./ofertas.js";
import { tabela, rpc } from "../dados/banco.js";

export class Curriculo extends Registro {
  static TABELA = "curriculos";
  static CAMPOS = ["semestre", "inicio_matricula", "fim_matricula", "status"];
  static MENSAGEM_DUPLICADO = "Já existe um currículo para esse semestre.";

  constructor(dados = {}) {
    super(dados);
    this.semestre = dados.semestre ?? "";
    this.inicio_matricula = dados.inicio_matricula ?? "";
    this.fim_matricula = dados.fim_matricula ?? "";
    this.status = dados.status ?? "planejado";
  }

  static listar() {
    return super.listar({ ordem: ["semestre", "desc"] });
  }

  static async atual() {
    const curriculos = await Curriculo.listar();
    return curriculos.find(c => c.status === "aberto") || curriculos[0] || null;
  }

  validar() {
    this.semestre = texto(this.semestre);
    exigir(/^\d{4}\/[12]$/.test(this.semestre), "Informe o semestre no formato AAAA/1 ou AAAA/2 (ex.: 2027/1).");
    exigir(this.inicio_matricula && this.fim_matricula, "Informe o início e o fim do período de matrículas.");
    exigir(this.fim_matricula >= this.inicio_matricula, "O fim do período não pode ser antes do início.");
  }

  periodoAberto(data = hoje()) {
    return this.status === "aberto" && data >= this.inicio_matricula && data <= this.fim_matricula;
  }

  situacao(data = hoje()) {
    if (this.status !== "aberto") return this.status;
    if (data < this.inicio_matricula) return "aguardando";
    if (data > this.fim_matricula) return "prazo_esgotado";
    return "aberto";
  }

  ofertas() {
    return Oferta.listar({ filtro: { curriculo_id: this.id } });
  }

  async abrirPeriodo() {
    exigir(this.status === "planejado", "Só é possível abrir o período de um currículo planejado.");
    const [ofertas, abertos] = await Promise.all([
      tabela("ofertas").listar({ filtro: { curriculo_id: this.id } }),
      tabela("curriculos").listar({ filtro: { status: "aberto" } })
    ]);
    exigir(ofertas.length, "Adicione pelo menos uma disciplina ao currículo antes de abrir as matrículas.");
    exigir(!abertos.length, `O período do semestre ${abertos[0]?.semestre} ainda está aberto. Encerre-o antes.`);
    this.status = "aberto";
    return this.salvar();
  }

  prazoTerminou(data = hoje()) {
    return data > this.fim_matricula;
  }

  async encerrarPeriodo() {
    exigir(this.status === "aberto", "Só é possível encerrar um período aberto.");
    const resultado = await rpc("encerrar_periodo", { p_curriculo: this.id });
    Object.assign(this, await Curriculo.buscar(this.id));
    return resultado;
  }

  async excluir() {
    exigir(this.status === "planejado", "Só currículos ainda planejados podem ser excluídos.");
    for (const oferta of await tabela("ofertas").listar({ filtro: { curriculo_id: this.id } })) {
      await tabela("ofertas").remover(oferta.id);
    }
    await super.excluir();
  }
}
