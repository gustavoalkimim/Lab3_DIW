// Ponto único de acesso aos dados. As camadas de cima (gestao/) só conhecem esta interface:
//   auth.entrar / auth.sair / auth.sessao / auth.criarConta
//   tabela(nome).listar / buscar / inserir / atualizar / remover
//   rpc(nome, argumentos)
// A implementação é o Supabase (supabase-js) ou, sem credenciais, o modo demonstração no navegador.
import { SUPABASE_URL, SUPABASE_ANON_KEY, MOSTRAR_CONTAS_DE_TESTE } from "./config.js";
import * as supabase from "./supabaseBanco.js";
import * as local from "./bancoLocal.js";

const pedeDemo = new URLSearchParams(location.search).has("demo");
export const MODO_DEMO = pedeDemo || !SUPABASE_URL || !SUPABASE_ANON_KEY;
export const CONTAS_DE_TESTE = MODO_DEMO || MOSTRAR_CONTAS_DE_TESTE;

const impl = MODO_DEMO ? local : supabase;
if (!MODO_DEMO) supabase.conectar(SUPABASE_URL, SUPABASE_ANON_KEY);

export const auth = impl.auth;
export const tabela = impl.tabela;
export const rpc = impl.rpc;
export const restaurarDemo = local.restaurar;
