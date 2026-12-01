// Sessão do usuário logado (Supabase Auth + perfil com o papel)
import { auth, MODO_DEMO, CONTAS_DE_TESTE, restaurarDemo } from "../dados/banco.js";
import { Usuario } from "./usuarios.js";

let atual = null;

export const modoDemonstracao = () => MODO_DEMO;
export const mostrarContasDeTeste = () => CONTAS_DE_TESTE;
export const restaurarDadosDemo = () => restaurarDemo();
export const usuarioAtual = () => atual;
export const papel = () => atual?.papel ?? null;

async function carregarPerfil(sessao) {
  const usuario = await Usuario.buscar(sessao.id);
  if (!usuario) {
    await auth.sair();
    throw new Error("Sua conta não tem perfil no sistema. Procure a secretaria.");
  }
  atual = usuario;
  return usuario;
}

export async function entrar(email, senha) {
  return carregarPerfil(await auth.entrar(email, senha));
}

export async function restaurar() {
  const sessao = await auth.sessao();
  return sessao ? carregarPerfil(sessao) : null;
}

export async function sair() {
  atual = null;
  await auth.sair();
}
