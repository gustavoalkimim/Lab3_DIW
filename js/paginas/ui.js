// Peças de interface reaproveitadas por todas as telas (Bootstrap 5)
export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

export const esc = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const data = iso => iso ? new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("pt-BR") : "—";
export const dataHora = iso => iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const SELOS = {
  // situação do currículo / período
  planejado: ["Planejado", "neutro", "pencil-square"],
  aguardando: ["Matrículas em breve", "info", "calendar-event"],
  aberto: ["Matrículas abertas", "sucesso", "door-open"],
  prazo_esgotado: ["Prazo terminou", "aviso", "hourglass-bottom"],
  encerrado: ["Encerrado", "neutro", "lock"],
  // oferta
  aberta: ["Recebendo matrículas", "info", "person-plus"],
  lotada: ["Lotada", "aviso", "people-fill"],
  abaixo: ["Abaixo de 3 alunos", "aviso", "exclamation-triangle"],
  ativa: ["Ativa", "sucesso", "check2-circle"],
  cancelada: ["Cancelada", "erro", "x-octagon"],
  // matrícula e tipo
  matricula_ativa: ["Matriculado", "sucesso", "check2-circle"],
  matricula_cancelada: ["Cancelada", "neutro", "slash-circle"],
  obrigatoria: ["Obrigatória", "destaque", "1-circle"],
  optativa: ["Optativa", "info", "shuffle"],
  // cobrança
  inscricao: ["Inscrição", "info", "send"],
  atualizacao: ["Atualização", "aviso", "arrow-repeat"],
  fechamento: ["Fechamento", "sucesso", "receipt-cutoff"],
  promovida: ["Assumiu a vaga de obrigatória", "info", "arrow-up-circle"],
  // papéis
  secretaria: ["Secretaria", "destaque", "building"],
  aluno: ["Aluno", "info", "mortarboard"],
  professor: ["Professor", "sucesso", "person-video3"]
};

export function selo(chave, textoAlternativo = null) {
  const [texto, tom, icone] = SELOS[chave] || [chave, "neutro", "question-circle"];
  return `<span class="badge selo selo-${tom}"><i class="bi bi-${icone}" aria-hidden="true"></i>${esc(textoAlternativo ?? texto)}</span>`;
}

// Situação visível da oferta: "aberta" vira "lotada" quando chega a 60
export const situacaoOferta = oferta => oferta.status === "aberta" && oferta.estaLotada() ? "lotada" : oferta.status;

// Barra de ocupação da turma (mínimo de 3 para ocorrer, máximo de vagas)
export function ocupacao(oferta, minimo = 3) {
  const pct = Math.min(100, Math.round((oferta.ocupadas / oferta.vagas) * 100));
  const tom = oferta.estaLotada() ? "lotada" : oferta.ocupadas < minimo ? "abaixo" : "ok";
  const legenda = `${oferta.ocupadas} de ${oferta.vagas} vagas ocupadas`;
  return `<div class="ocupacao ${tom}" title="${legenda}">
      <div class="ocupacao-numeros"><strong>${oferta.ocupadas}</strong><span>/${oferta.vagas}</span></div>
      <div class="ocupacao-barra" role="progressbar" aria-label="${legenda}" aria-valuemin="0" aria-valuemax="${oferta.vagas}" aria-valuenow="${oferta.ocupadas}">
        <span style="width:${pct}%"></span><i style="left:${(minimo / oferta.vagas) * 100}%" aria-hidden="true"></i>
      </div>
    </div>`;
}

export const carregando = (texto = "Carregando…") =>
  `<div class="carregando" role="status"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>${esc(texto)}</div>`;

export const vazio = (texto, icone = "inbox", titulo = "") =>
  `<div class="estado"><i class="bi bi-${icone}" aria-hidden="true"></i>${titulo ? `<strong>${esc(titulo)}</strong>` : ""}<span>${esc(texto)}</span></div>`;

export const falha = erro =>
  `<div class="alert aviso-bloco erro" role="alert">
     <i class="bi bi-wifi-off" aria-hidden="true"></i>
     <span>${esc(erro.message)}</span>
     <button class="btn btn-sm btn-outline-danger" data-acao="recarregar"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i>Tentar novamente</button>
   </div>`;

export function avisar(mensagem, tipo = "success") {
  const icones = { success: ["check-circle-fill", "sucesso"], danger: ["exclamation-triangle-fill", "erro"], info: ["info-circle-fill", "info"] };
  const [icone, tom] = icones[tipo] || icones.info;
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", tipo === "danger" ? "alert" : "status");
  el.innerHTML = `<div class="toast-body"><i class="bi bi-${icone} icone-${tom}" aria-hidden="true"></i>
    <span class="flex-grow-1">${esc(mensagem)}</span>
    <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Fechar aviso"></button></div>`;
  $("#toasts").append(el);
  el.addEventListener("hidden.bs.toast", () => el.remove());
  bootstrap.Toast.getOrCreateInstance(el, { delay: 5000 }).show();
}

const modalEl = () => $("#modal");
export function abrirModal(titulo, corpo, tamanho = "") {
  $("#modal .modal-dialog").className = `modal-dialog modal-dialog-centered modal-dialog-scrollable ${tamanho}`;
  $("#modal-titulo").textContent = titulo;
  $("#modal-corpo").innerHTML = `<div id="modal-erro" class="alert aviso-bloco erro mb-3 d-none" role="alert"></div>${corpo}`;
  bootstrap.Modal.getOrCreateInstance(modalEl()).show();
}
export const fecharModal = () => bootstrap.Modal.getOrCreateInstance(modalEl()).hide();

export function erroNoModal(mensagem) {
  const el = $("#modal-erro");
  if (!el) return mensagem && avisar(mensagem, "danger");
  el.innerHTML = `<i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><span>${esc(mensagem)}</span>`;
  el.classList.toggle("d-none", !mensagem);
  if (mensagem) el.scrollIntoView({ block: "nearest" });
}

// Envio de formulário: valida, mostra "Salvando…", só dá sucesso depois da resposta e preserva os campos no erro
export function aoEnviar(form, acao, textoCarregando = "Salvando…") {
  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;
    const botao = form.querySelector("[type=submit]");
    const textoOriginal = botao.innerHTML;
    botao.disabled = true;
    botao.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>${esc(textoCarregando)}`;
    erroNoModal("");
    try {
      await acao(form);
    } catch (erro) {
      erroNoModal(erro.message);
    } finally {
      botao.disabled = false;
      botao.innerHTML = textoOriginal;
    }
  });
}

// Atenção: "mensagem" é HTML; quem chama deve escapar com esc() todo texto vindo do usuário ou do banco.
export function confirmar({ titulo, mensagem, botao = "Confirmar", cor = "danger", voltar = "Voltar" }, acao) {
  abrirModal(titulo, `<div class="mb-4">${mensagem}</div>
    <form id="form-confirmar" class="d-flex justify-content-end gap-2" novalidate>
      <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">${esc(voltar)}</button>
      <button type="submit" class="btn btn-${cor}">${esc(botao)}</button>
    </form>`);
  aoEnviar($("#form-confirmar"), acao, "Aguarde…");
}

// Ação de botão fora de formulário (matricular, cancelar…): trava o botão até a resposta
export async function comBotao(botao, acao) {
  const original = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Aguarde…`;
  try {
    return await acao();
  } catch (erro) {
    avisar(erro.message, "danger");
  } finally {
    if (botao.isConnected) {
      botao.disabled = false;
      botao.innerHTML = original;
    }
  }
}

export const recarregar = () => window.dispatchEvent(new Event("unimatricula:recarregar"));

export const cabecalho = (titulo, subtitulo = "", acoes = "") => `
  <header class="cabecalho-pagina">
    <div>
      <h1>${esc(titulo)}</h1>
      ${subtitulo ? `<p>${subtitulo}</p>` : ""}
    </div>
    ${acoes ? `<div class="d-flex flex-wrap gap-2">${acoes}</div>` : ""}
  </header>`;

export const detalhes = pares => `<dl class="lista-dados">${pares.map(([rotulo, valor]) =>
  `<dt>${esc(rotulo)}</dt><dd>${valor}</dd>`).join("")}</dl>`;

export const opcoes = (itens, selecionado, rotulo = i => i.nome, vazioTexto = "Selecione…") =>
  `<option value="">${esc(vazioTexto)}</option>` + itens.map(i =>
    `<option value="${esc(i.id)}" ${String(i.id) === String(selecionado ?? "") ? "selected" : ""}>${esc(rotulo(i))}</option>`).join("");

// Campo de formulário Bootstrap com label ligada e mensagem de erro
export const campo = ({ id, rotulo, tipo = "text", valor = "", attrs = "", ajuda = "", erro = "Preencha este campo.", col = "col-12" }) => `
  <div class="${col}">
    <label class="form-label" for="${id}">${esc(rotulo)}</label>
    <input type="${tipo}" class="form-control" id="${id}" name="${id}" value="${esc(valor)}" ${attrs}>
    ${ajuda ? `<div class="form-text">${ajuda}</div>` : ""}
    <div class="invalid-feedback">${esc(erro)}</div>
  </div>`;

export const porId = itens => new Map(itens.map(i => [String(i.id), i]));
