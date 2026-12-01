// Credenciais do projeto Supabase (Settings → API).
// A chave publishable (antiga "anon") é pública por natureza: quem protege os dados são as políticas
// de RLS (supabase/03_politicas.sql). NUNCA coloque aqui a secret key (antiga service_role).
// Com os dois campos vazios, o sistema roda em modo demonstração (dados salvos no navegador).
export const SUPABASE_URL = "https://gduyfovsrmdbtnqvlxry.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_u2EJo8WDeAYGe6qn50sG6A_X_gwyajM";

// Mostra as contas fictícias do 04_seed.sql na tela de login (útil na apresentação).
// No modo demonstração elas sempre aparecem. Antes de publicar com dados reais, deixe false.
export const MOSTRAR_CONTAS_DE_TESTE = true;
