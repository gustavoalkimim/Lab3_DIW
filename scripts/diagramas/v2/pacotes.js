// Diagrama de pacotes (visão lógica): cada pacote é uma pasta real do projeto
import { criarUml, CORES } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Pacotes · Visão Lógica (${versao})`, "Cada pacote é uma pasta do projeto · seta tracejada: quem usa aponta para quem é usado")];

  // Pacote com a lista de arquivos em colunas
  const pacoteArquivos = (x, y, w, nome, descricao, arquivos, colunas, o = {}) => {
    const linhas = Math.ceil(arquivos.length / colunas);
    const h = 34 + 50 + linhas * 24 + 22;
    const p = u.pacote(x, y, w, h, nome, o);
    els.push(...p.els);
    els.push(u.texto(x + 18, y + 46, descricao, { tamanho: 15, cor: "#495057" }));
    const larguraColuna = (w - 36) / colunas;
    arquivos.forEach((a, i) => {
      const cx = x + 18 + Math.floor(i / linhas) * larguraColuna;
      const cy = y + 76 + (i % linhas) * 24;
      els.push(u.texto(cx, cy, "▫ " + a, { tamanho: 15 }));
    });
    return p;
  };

  const ROXO = { fundo: CORES.roxo, cor: CORES.tracoRoxo, fundoCorpo: "#f8f0fc" };
  const AZUL = { fundo: CORES.azul, cor: CORES.tracoAzul, fundoCorpo: "#e7f5ff" };
  const VERDE = { fundo: CORES.verde, cor: CORES.tracoVerde, fundoCorpo: "#ebfbee" };
  const LARANJA = { fundo: CORES.laranja, cor: CORES.tracoLaranja, fundoCorpo: "#fff4e6" };
  const CINZA = { fundo: CORES.cinza, cor: CORES.tracoSuave, fundoCorpo: "#f8f9fa" };

  const W = 980, X = 40;
  const pagina = pacoteArquivos(X, 120, W, "interface (raiz)", "Página única e estilos sobre o Bootstrap",
    ["index.html", "css/tokens.css", "css/base.css", "css/componentes.css", "css/telas.css"], 3, CINZA);
  const paginas = pacoteArquivos(X, pagina.base + 90, W, "js/paginas", "Construção dinâmica das páginas: uma tela por arquivo, montada pelo papel do usuário",
    ["app.js (rotas por papel)", "ui.js (Bootstrap: modais, toasts, selos)", "tema.js (claro e escuro)", "telaLogin.js", "telaInicio.js", "telaCurriculos.js",
      "telaDisciplinas.js", "telaCursos.js", "telaUsuarios.js", "telaCobrancas.js", "telaMatricula.js", "telaHistorico.js", "telaTurmas.js"], 3, ROXO);
  const gestao = pacoteArquivos(X, paginas.base + 90, W, "js/gestao", "Regras de negócio: uma classe do diagrama de classes por arquivo",
    ["registro.js (Registro)", "usuarios.js (Usuario, Aluno,", "   Professor, Secretaria)", "sessao.js (login, papel, modo demo)", "cursos.js (Curso)", "disciplinas.js (Disciplina)",
      "curriculos.js (Curriculo)", "ofertas.js (Oferta)", "matriculas.js (Matricula)", "cobrancas.js (NotificacaoCobranca,", "   SistemaCobrancas)"], 3, AZUL);
  const dados = pacoteArquivos(X, gestao.base + 90, W, "js/dados", "Acesso a dados: único ponto que fala com o banco (auth, tabela(), rpc())",
    ["banco.js (interface única)", "supabaseBanco.js (supabase-js)", "bancoLocal.js (modo demonstração)", "seedDemo.js", "config.js (URL e anon key)"], 3, VERDE);

  const XD = X + W + 160, WD = 520;
  const vendor = pacoteArquivos(XD, paginas.y + 10, WD, "vendor", "Bibliotecas locais (funciona sem internet)",
    ["bootstrap 5.3.3 (CSS + bundle JS)", "bootstrap-icons 1.11.3", "supabase-js 2.49.4 (UMD)", "fontes Barlow"], 1, CINZA);
  const sql = pacoteArquivos(XD, dados.y - 40, WD, "supabase (scripts SQL)", "Código do banco, rodado uma vez no SQL Editor",
    ["01_tabelas.sql", "02_funcoes.sql (triggers, encerrar_periodo)", "03_politicas.sql (RLS)", "04_seed.sql (dados fictícios)"], 1, LARANJA);
  els.push(u.texto(XD, sql.base + 12, "O serviço Supabase em execução (Auth, PostgREST, PostgreSQL)\naparece no diagrama de componentes.", { tamanho: 14, cor: "#495057" }));

  // Dependências
  const dep = (pontos, texto, em) => els.push(u.seta(pontos, { tracejado: true, espessura: 1.5, cor: CORES.traco, rotulo: { texto, em, tamanho: 14 } }));
  dep([[X + 300, pagina.base], [X + 300, paginas.y]], "«import» app.js", [X + 300, (pagina.base + paginas.y) / 2]);
  dep([[X + 300, paginas.base], [X + 300, gestao.y]], "«use» regras", [X + 300, (paginas.base + gestao.y) / 2]);
  dep([[X + 300, gestao.base], [X + 300, dados.y]], "«use» tabela() / rpc() / auth", [X + 300, (gestao.base + dados.y) / 2]);
  dep([[X + W, paginas.y + 120], [vendor.x, paginas.y + 120]], "«use» Bootstrap", [(X + W + vendor.x) / 2, paginas.y + 120]);
  dep([[X + W, pagina.y + 90], [XD + WD / 2, pagina.y + 90], [XD + WD / 2, vendor.y]], "«load» CSS e JS", [XD + WD / 2 - 170, pagina.y + 90]);
  dep([[X + W, dados.y + 90], [XD - 60, dados.y + 90], [XD - 60, vendor.base - 30], [vendor.x, vendor.base - 30]], "«use» supabase-js", [XD - 60, vendor.base + 70]);
  dep([[X + W, dados.y + 150], [sql.x, dados.y + 150]], "«access» via supabase-js", [(X + W + sql.x) / 2, dados.y + 128]);

  const n = u.nota(XD, gestao.y + 10, "Camadas só descem: js/paginas só importa\njs/gestao (até o modo demonstração chega\npela sessao.js) e js/gestao não monta HTML.\nCom config.js vazio, banco.js usa\nbancoLocal.js (mesma interface).", { tamanho: 15 });
  els.push(...n.els);
  return els;
}
