let cliente = null;
let clienteCadastro = null;

export function conectar(url, chave) {
  if (!window.supabase?.createClient) throw new Error("Biblioteca supabase-js não carregada.");
  cliente = window.supabase.createClient(url, chave);
  clienteCadastro = window.supabase.createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "unimatricula-cadastro" }
  });
}

const MENSAGENS_AUTH = [
  [/invalid login credentials/i, "E-mail ou senha incorretos."],
  [/email not confirmed/i, "Confirme o e-mail antes de entrar (ou desligue a confirmação de e-mail no Supabase)."],
  [/already registered|already been registered/i, "Este e-mail já está cadastrado."],
  [/password should be at least/i, "A senha precisa ter pelo menos 6 caracteres."],
  [/rate limit/i, "Muitas tentativas seguidas. Aguarde um minuto e tente de novo."]
];

function traduzir(error) {
  const msg = error?.message || "";
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return "Não foi possível conectar ao Supabase. Verifique a internet.";
  for (const [padrao, texto] of MENSAGENS_AUTH) if (padrao.test(msg)) return texto;
  switch (error?.code) {
    case "23505": return "Já existe um registro com esses dados (valor que não pode se repetir).";
    case "23503": return "Não é possível concluir: há registros ligados a este.";
    case "23514": return "Os dados não atendem às regras do banco: " + msg;
    case "42501": return "Você não tem permissão para esta ação.";
    case "P0001": return msg;
    default: return msg || "Erro inesperado no banco de dados.";
  }
}

function conferir({ data, error }) {
  if (error) {
    const erro = new Error(traduzir(error));
    erro.codigo = error.code;
    throw erro;
  }
  return data;
}

async function executar(consulta) {
  let resposta;
  try {
    resposta = await consulta;
  } catch (erro) {
    throw new Error(traduzir(erro));
  }
  return conferir(resposta);
}

export const auth = {
  async entrar(email, senha) {
    const data = await executar(cliente.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha }));
    return { id: data.user.id, email: data.user.email };
  },
  async sair() {
    await cliente.auth.signOut();
  },
  async sessao() {
    const data = await executar(cliente.auth.getSession());
    const usuario = data.session?.user;
    return usuario ? { id: usuario.id, email: usuario.email } : null;
  },
  async criarConta(email, senha) {
    const data = await executar(clienteCadastro.auth.signUp({ email: email.trim().toLowerCase(), password: senha }));
    if (!data.user || data.user.identities?.length === 0) throw new Error("Este e-mail já está cadastrado.");
    await clienteCadastro.auth.signOut();
    return data.user.id;
  }
};

export function tabela(nome) {
  return {
    async listar({ filtro = {}, ordem = null } = {}) {
      let consulta = cliente.from(nome).select("*");
      for (const [campo, valor] of Object.entries(filtro)) {
        consulta = Array.isArray(valor) ? consulta.in(campo, valor) : consulta.eq(campo, valor);
      }
      const [campoOrdem, sentido] = Array.isArray(ordem) ? ordem : [ordem, "asc"];
      if (campoOrdem) consulta = consulta.order(campoOrdem, { ascending: sentido !== "desc" });
      return executar(consulta);
    },
    async buscar(id) {
      return executar(cliente.from(nome).select("*").eq("id", id).maybeSingle());
    },
    async inserir(dados) {
      return executar(cliente.from(nome).insert(dados).select().single());
    },
    async atualizar(id, dados) {
      const data = await executar(cliente.from(nome).update(dados).eq("id", id).select());
      if (!data.length) throw new Error("Registro não encontrado ou sem permissão para alterar.");
      return data[0];
    },
    async remover(id) {
      const data = await executar(cliente.from(nome).delete().eq("id", id).select("id"));
      if (!data.length) throw new Error("Registro não encontrado ou sem permissão para excluir.");
    }
  };
}

export async function rpc(nome, argumentos = {}) {
  return executar(cliente.rpc(nome, argumentos));
}
