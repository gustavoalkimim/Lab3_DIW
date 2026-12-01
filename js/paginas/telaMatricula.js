// Aluno: matricula-se em até 4 obrigatórias + 2 optativas, cancela e confirma a inscrição (notifica cobranças)
import { $, cabecalho, selo, situacaoOferta, ocupacao, data, dataHora, esc, vazio, carregando, avisar, confirmar, fecharModal, recarregar, plural, porId, comBotao } from "./ui.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Disciplina } from "../gestao/disciplinas.js";
import { Matricula } from "../gestao/matriculas.js";
import { Professor } from "../gestao/usuarios.js";
import { SistemaCobrancas } from "../gestao/cobrancas.js";

const LIMITES = Matricula.LIMITES;

export async function telaMatricula(area, aluno) {
  area.innerHTML = cabecalho("Matrícula") + carregando();
  const curriculo = await Curriculo.atual();
  if (!curriculo) {
    area.innerHTML = cabecalho("Matrícula") + `<div class="card painel">${vazio("A secretaria ainda não publicou o currículo do semestre.", "calendar-x", "Nenhum semestre disponível")}</div>`;
    return;
  }

  const [ofertasTodas, disciplinas, professores, minhas, cobranca] = await Promise.all([
    curriculo.ofertas(), Disciplina.listar(), Professor.listar(),
    aluno.minhasMatriculas(curriculo), SistemaCobrancas.situacao(aluno, curriculo)
  ]);
  const discs = porId(disciplinas);
  const profs = porId(professores);
  const ofertas = ofertasTodas
    .filter(o => String(discs.get(String(o.disciplina_id))?.curso_id) === String(aluno.curso_id))
    .sort((a, b) => String(discs.get(String(a.disciplina_id))?.codigo).localeCompare(String(discs.get(String(b.disciplina_id))?.codigo)));
  const codigoDe = m => String(discs.get(String(ofertasTodas.find(o => String(o.id) === String(m.oferta_id))?.disciplina_id))?.codigo);
  const ativas = minhas.filter(m => m.status === "ativa").sort((a, b) => codigoDe(a).localeCompare(codigoDe(b)));
  const minhaDe = oferta => minhas.find(m => String(m.oferta_id) === String(oferta.id));
  const qtd = { obrigatoria: Matricula.contar(minhas, "obrigatoria"), optativa: Matricula.contar(minhas, "optativa") };
  const aberto = curriculo.periodoAberto();
  const situacao = curriculo.situacao();
  const nomeDisc = oferta => discs.get(String(oferta.disciplina_id)) || {};

  const avisoPeriodo = {
    aguardando: `As matrículas começam em ${data(curriculo.inicio_matricula)}.`,
    prazo_esgotado: `O prazo de matrículas terminou em ${data(curriculo.fim_matricula)}. Aguarde a secretaria encerrar o período.`,
    encerrado: "O período deste semestre foi encerrado. Veja no histórico quais disciplinas vão ocorrer.",
    planejado: "O currículo ainda está sendo preparado pela secretaria."
  }[situacao];

  const contador = tipo => {
    const cheio = qtd[tipo] >= LIMITES[tipo];
    return `<div class="contador ${cheio ? "cheio" : ""}">
      <span class="contador-rotulo">${tipo === "obrigatoria" ? "Obrigatórias (1ª opção)" : "Optativas (alternativas)"}</span>
      <span class="contador-valor"><strong>${qtd[tipo]}</strong>/${LIMITES[tipo]}</span>
      <span class="contador-pontos" aria-hidden="true">${Array.from({ length: LIMITES[tipo] }, (_, i) => `<i class="${i < qtd[tipo] ? "cheio" : ""}"></i>`).join("")}</span>
    </div>`;
  };

  const estadoInscricao = () => {
    if (!cobranca.ultima) return ativas.length
      ? `<p class="mb-2"><i class="bi bi-exclamation-circle me-1" aria-hidden="true"></i>Inscrição <strong>não confirmada</strong>. Confirme para o sistema de cobranças ser notificado.</p>`
      : `<p class="mb-2 texto-2">Escolha suas disciplinas e depois confirme a inscrição.</p>`;
    if (cobranca.desatualizada) return `<p class="mb-2"><i class="bi bi-arrow-repeat me-1" aria-hidden="true"></i>Suas disciplinas mudaram depois da confirmação de ${dataHora(cobranca.ultima.criada_em)}. Atualize a cobrança.</p>`;
    return `<p class="mb-2"><i class="bi bi-check2-circle me-1 icone-sucesso" aria-hidden="true"></i>Inscrição confirmada em ${dataHora(cobranca.ultima.criada_em)} · ${plural(cobranca.ultima.total_creditos, "crédito", "créditos")} enviados ao sistema de cobranças.</p>`;
  };
  const podeConfirmar = aberto && (cobranca.ultima ? cobranca.desatualizada : ativas.length > 0);

  area.innerHTML = cabecalho(`Matrícula · ${curriculo.semestre}`,
    `Período de matrículas: ${data(curriculo.inicio_matricula)} a ${data(curriculo.fim_matricula)}`, selo(situacao)) + `
    ${avisoPeriodo ? `<div class="alert aviso-bloco aviso mb-4"><i class="bi bi-info-circle" aria-hidden="true"></i><span>${avisoPeriodo}</span>${situacao === "encerrado" ? `<a class="btn btn-sm btn-outline-secondary" href="#historico">Ver histórico</a>` : ""}</div>` : ""}

    <section class="card painel painel-destaque mb-4" aria-labelledby="resumo-titulo">
      <div class="painel-corpo">
        <h2 id="resumo-titulo" class="visually-hidden">Resumo da inscrição</h2>
        <div class="resumo-matricula">
          ${contador("obrigatoria")}
          ${contador("optativa")}
          <div class="contador">
            <span class="contador-rotulo">Créditos no semestre</span>
            <span class="contador-valor"><strong>${cobranca.total}</strong></span>
          </div>
        </div>
        <div class="inscricao mt-3">
          <div class="flex-grow-1">${estadoInscricao()}</div>
          ${aberto ? `<button class="btn ${podeConfirmar ? "btn-primary" : "btn-outline-secondary"}" id="confirmar-inscricao" ${podeConfirmar ? "" : "disabled"}>
            <i class="bi bi-send-check" aria-hidden="true"></i>${cobranca.ultima ? "Atualizar cobrança" : "Confirmar inscrição"}</button>` : ""}
        </div>
      </div>
    </section>

    <section class="secao" aria-labelledby="minhas-titulo">
      <h2 id="minhas-titulo" class="h4">Minhas disciplinas <span class="contagem-titulo">${ativas.length}</span></h2>
      ${ativas.length ? `<div class="card painel"><ul class="lista-matriculas">
        ${ativas.map(m => {
          const oferta = ofertasTodas.find(o => String(o.id) === String(m.oferta_id));
          const d = nomeDisc(oferta);
          return `<li>
            <div class="flex-grow-1"><strong>${esc(d.codigo)} · ${esc(d.nome)}</strong>
              <small class="d-block texto-3">${esc(profs.get(String(oferta.professor_id))?.nome || "—")} · ${plural(d.creditos, "crédito", "créditos")}</small></div>
            ${selo(m.tipo)}
            ${aberto ? `<button class="btn btn-sm btn-outline-danger" data-cancelar="${m.id}"><i class="bi bi-x-lg" aria-hidden="true"></i>Cancelar</button>` : ""}
          </li>`;
        }).join("")}
      </ul></div>` : `<div class="card painel">${vazio(aberto ? "Escolha as disciplinas na lista abaixo." : "Você não tem matrículas ativas neste semestre.", "journal")}</div>`}
    </section>

    <section class="secao" aria-labelledby="ofertas-titulo">
      <h2 id="ofertas-titulo" class="h4">Disciplinas ofertadas <span class="contagem-titulo">${ofertas.length}</span></h2>
      <p class="texto-2">Disciplinas do seu curso neste semestre. A turma fecha ao chegar a 60 alunos e só ocorre com pelo menos 3.</p>
      ${ofertas.length ? `<div class="grade-cartoes">${ofertas.map(o => {
        const d = nomeDisc(o);
        const minha = minhaDe(o);
        const matriculado = minha?.status === "ativa";
        // Motivo visível (tooltip em botão desabilitado não aparece no mouse, no teclado nem no leitor de tela)
        const motivoTexto = () => {
          const motivos = [];
          if (!aberto) motivos.push("Fora do período de matrículas.");
          else if (!o.aceitaMatriculas()) motivos.push("Sem vagas: a turma chegou a " + o.vagas + " alunos.");
          else {
            if (qtd.obrigatoria >= LIMITES.obrigatoria) motivos.push("Você já tem " + LIMITES.obrigatoria + " obrigatórias.");
            if (qtd.optativa >= LIMITES.optativa) motivos.push("Você já tem " + LIMITES.optativa + " optativas.");
          }
          return motivos.length ? `<p class="motivo small mt-2 mb-0"><i class="bi bi-info-circle me-1" aria-hidden="true"></i>${motivos.join(" ")}</p>` : "";
        };
        const botao = tipo => {
          const motivo = !aberto ? "Fora do período" : !o.aceitaMatriculas() ? "Sem vagas" : qtd[tipo] >= LIMITES[tipo] ? `Limite de ${LIMITES[tipo]} atingido` : "";
          return `<button class="btn btn-sm ${tipo === "obrigatoria" ? "btn-primary" : "btn-outline-primary"}" data-matricular="${o.id}" data-tipo="${tipo}" ${motivo ? `disabled title="${motivo}"` : ""}>
            <i class="bi bi-${tipo === "obrigatoria" ? "1-circle" : "shuffle"}" aria-hidden="true"></i>${tipo === "obrigatoria" ? "Obrigatória" : "Optativa"}</button>`;
        };
        return `<article class="card painel cartao ${matriculado ? "cartao-marcado" : ""}">
          <div class="painel-corpo">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div><span class="codigo">${esc(d.codigo)}</span><h3 class="h6 mb-0">${esc(d.nome)}</h3></div>
              ${matriculado ? selo("matricula_ativa") : selo(situacaoOferta(o))}
            </div>
            <p class="small texto-3 mb-3">${esc(profs.get(String(o.professor_id))?.nome || "—")} · ${plural(d.creditos, "crédito", "créditos")}</p>
            ${ocupacao(o)}
            <div class="acoes mt-3">${matriculado ? `<span class="small texto-2">Matriculado como ${minha.tipo === "obrigatoria" ? "obrigatória" : "optativa"}</span>` : o.status === "aberta" ? botao("obrigatoria") + botao("optativa") : ""}</div>
            ${!matriculado && o.status === "aberta" ? motivoTexto() : ""}
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="card painel">${vazio("Nenhuma disciplina do seu curso foi ofertada neste semestre.", "journal-x")}</div>`}
    </section>`;

  area.querySelectorAll("[data-matricular]").forEach(b => b.onclick = () => comBotao(b, async () => {
    const oferta = ofertasTodas.find(o => String(o.id) === b.dataset.matricular);
    await aluno.matricular(oferta, b.dataset.tipo, curriculo);
    avisar(`Matrícula em ${nomeDisc(oferta).nome} feita como ${b.dataset.tipo === "obrigatoria" ? "obrigatória" : "optativa"}.`);
    recarregar();
  }));

  area.querySelectorAll("[data-cancelar]").forEach(b => b.onclick = () => {
    const matricula = minhas.find(m => String(m.id) === b.dataset.cancelar);
    const oferta = ofertasTodas.find(o => String(o.id) === String(matricula.oferta_id));
    confirmar({
      titulo: "Cancelar matrícula",
      mensagem: `Cancelar a matrícula em <strong>${esc(nomeDisc(oferta).nome)}</strong>? Você pode se matricular de novo enquanto o período estiver aberto e houver vaga.`,
      botao: "Cancelar matrícula", voltar: "Manter"
    }, async () => {
      await aluno.cancelarMatricula(matricula, curriculo);
      fecharModal();
      avisar("Matrícula cancelada.");
      recarregar();
    });
  });

  $("#confirmar-inscricao", area)?.addEventListener("click", () => {
    const itens = cobranca.itens;
    confirmar({
      titulo: cobranca.ultima ? "Atualizar cobrança" : "Confirmar inscrição",
      mensagem: `<p>O sistema de cobranças será notificado com ${plural(itens.length, "disciplina", "disciplinas")} (${plural(cobranca.total, "crédito", "créditos")}):</p>
        <ul class="lista-curta">${itens.map(i => `<li><strong>${esc(i.codigo)}</strong> ${esc(i.nome)} · ${i.creditos} cr. · ${i.tipo === "obrigatoria" ? "obrigatória" : "optativa"}</li>`).join("") || "<li>Nenhuma disciplina (cobrança zerada)</li>"}</ul>`,
      botao: "Enviar", cor: "primary"
    }, async () => {
      await aluno.confirmarInscricao(curriculo);
      fecharModal();
      avisar("Inscrição confirmada. O sistema de cobranças foi notificado.");
      recarregar();
    });
  });
}
