import { Registro, exigir, texto, hoje } from "./registro.js";
import { Oferta } from "./ofertas.js";
import { tabela, rpc } from "../dados/banco.js";

// Currículo do semestre: as disciplinas ofertadas e o período de matrículas
export class Curriculo extends Registro {
  static TABELA = "curriculos";
  static CAMPOS = ["semestre", "inicio_matricula", "fim_matricula", "status"];
  static MENSAGEM_DUPLICADO = "Já existe um currículo para esse semestre.";

  constructor(dados = {}) {
    super(dados);
    this.semestre = dados.semestre ?? "";
    this.inicio_matricula = dados.inicio_matricula ?? "";
    this.fim_matricula = dados.fim_matricula ?? "";
    this.status = dados.status ?? "planejado"; // planejado | aberto | encerrado
  }

  static listar() {
    return super.listar({ ordem: ["semestre", "desc"] });
  }

  // Currículo com período aberto; se não houver, o mais recente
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

  // Aluno só pode se matricular ou cancelar dentro do período
  periodoAberto(data = hoje()) {
    return this.status === "aberto" && data >= this.inicio_matricula && data <= this.fim_matricula;
  }

  // planejado | aguardando | aberto | prazo_esgotado | encerrado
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

  // O prazo terminou? Antes disso, encerrar antecipa o fim do período para hoje
  prazoTerminou(data = hoje()) {
    return data > this.fim_matricula;
  }

  // Fim do período, numa única transação no banco (função encerrar_periodo):
  // disciplina com pelo menos 3 alunos fica ativa e as demais são canceladas; a optativa assume
  // o lugar da obrigatória cancelada; o sistema de cobranças recebe o fechamento de cada aluno.
  async encerrarPeriodo() {
    exigir(this.status === "aberto", "Só é possível encerrar um período aberto.");
    const resultado = await rpc("encerrar_periodo", { p_curriculo: this.id });
    Object.assign(this, await Curriculo.buscar(this.id));
    return resultado; // { ativas, canceladas, promovidas, notificadas }
  }

  async excluir() {
    exigir(this.status === "planejado", "Só currículos ainda planejados podem ser excluídos.");
    for (const oferta of await tabela("ofertas").listar({ filtro: { curriculo_id: this.id } })) {
      await tabela("ofertas").remover(oferta.id);
    }
    await super.excluir();
  }
}
