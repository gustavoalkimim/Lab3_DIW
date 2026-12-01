// Testa os scripts de supabase/ num PostgreSQL embutido (PGlite), sem precisar de conta no Supabase.
// Cria um esqueleto do schema auth do Supabase, roda 01..04 e confere as regras e a RLS de cada papel.
// Uso: npm run test:sql
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pasta = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "supabase");
const db = new PGlite({ extensions: { pgcrypto } });
const sql = (t) => db.exec(t);
const q = async (t, p) => (await db.query(t, p)).rows;
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? "OK   " : "FALHA") + " " + msg); if (!cond) falhas++; };

// Esqueleto do que o Supabase já traz pronto
await sql(`
  create role anon nologin; create role authenticated nologin;
  create schema extensions; create extension pgcrypto schema extensions;
  create schema auth;
  create table auth.users (instance_id uuid, id uuid primary key, aud text, role text, email text unique, encrypted_password text,
    email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz,
    confirmation_token text, email_change text, email_change_token_new text, recovery_token text);
  create table auth.identities (id uuid primary key, user_id uuid references auth.users(id), provider_id text, identity_data jsonb,
    provider text, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
`);
for (const f of ["01_tabelas.sql", "02_funcoes.sql", "03_politicas.sql", "04_seed.sql"]) {
  try { await sql(fs.readFileSync(path.join(pasta, f), "utf8")); console.log("rodou " + f); }
  catch (e) { console.log("ERRO em " + f + ": " + e.message); process.exit(1); }
}
await sql(fs.readFileSync(path.join(pasta, "04_seed.sql"), "utf8"));
const [{ n }] = await q("select count(*)::int n from public.matriculas");
ok(n === 70, `seed pode rodar duas vezes: ${n} matrículas (esperado 70)`);
const senhaOk = await q("select (encrypted_password = extensions.crypt('senha123', encrypted_password)) ok from auth.users where email='diego@example.com'");
ok(senhaOk[0].ok, "senha do seed confere com bcrypt");

const id = async email => (await q("select id from public.perfis where email=$1", [email]))[0].id;
const ofertaId = async (sem, cod) => (await q(`select o.id from ofertas o join curriculos c on c.id=o.curriculo_id join disciplinas d on d.id=o.disciplina_id where c.semestre=$1 and d.codigo=$2`, [sem, cod]))[0].id;
async function como(email, fn) {
  const uid = email ? await id(email) : "";
  await sql(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`);
  try { return await fn(uid); } finally { await sql("reset role; select set_config('request.jwt.claim.sub', '', false);"); }
}
const elisaId = await id("elisa@example.com");
const tenta = async (t, p) => { try { await q(t, p); return null; } catch (e) { return e.message; } };
const inserir = "insert into matriculas (aluno_id, oferta_id, tipo) values ($1,$2,$3)";

const es101 = await ofertaId("2027/1", "ES101"), es102 = await ofertaId("2027/1", "ES102"), es103 = await ofertaId("2027/1", "ES103");
const es106 = await ofertaId("2027/1", "ES106"), es107 = await ofertaId("2027/1", "ES107"), es108 = await ofertaId("2027/1", "ES108");
const es104 = await ofertaId("2027/1", "ES104");
const cc101 = await ofertaId("2027/1", "CC101"), calc = await ofertaId("2026/2", "ES105"), empre = await ofertaId("2026/2", "ES108");

await como("diego@example.com", async uid => {
  const minhas = await q("select * from matriculas");
  ok(minhas.every(m => m.aluno_id === uid) && minhas.length === 3, `aluno só vê as próprias matrículas (${minhas.length})`);
  const vagas = await q("select * from vagas_ocupadas()");
  ok(vagas.find(v => Number(v.oferta_id) === Number(es101))?.ocupadas === 59, "vagas_ocupadas mostra 59 em ES101 para o aluno");
  ok(await tenta(inserir, [uid, es101, "obrigatoria"]) === null, "60ª vaga aceita");
  ok(await tenta(inserir, [uid, es102, "obrigatoria"]) === null, "3ª obrigatória aceita");
  ok(await tenta(inserir, [uid, es103, "obrigatoria"]) === null, "4ª obrigatória aceita");
  const e5 = await tenta(inserir, [uid, es106, "obrigatoria"]);
  ok(/no máximo 4/.test(e5 || ""), "5ª obrigatória recusada: " + e5);
  ok(await tenta(inserir, [uid, es106, "optativa"]) === null, "1ª optativa aceita");
  ok(await tenta(inserir, [uid, es107, "optativa"]) === null, "2ª optativa aceita");
  const e3 = await tenta(inserir, [uid, es108, "optativa"]);
  ok(/no máximo 2/.test(e3 || ""), "3ª optativa recusada: " + e3);
  const eCurso = await tenta(inserir, [uid, cc101, "optativa"]);
  ok(/curso/.test(eCurso || ""), "disciplina de outro curso recusada: " + eCurso);
  const eOutro = await tenta(inserir, [elisaId, es108, "optativa"]);
  ok(/row-level security/.test(eOutro || ""), "aluno não matricula outra pessoa: " + eOutro);
  const ePassado = await tenta("update matriculas set status='ativa' where oferta_id=$1", [empre]);
  ok(/Fora do período/.test(ePassado || ""), "reativar matrícula de semestre encerrado recusado: " + ePassado);
  ok(await tenta("update matriculas set status='cancelada' where oferta_id=$1 and aluno_id=$2", [es107, uid]) === null, "cancelar dentro do período");
  const [notif] = await q("insert into notificacoes_cobranca (aluno_id, curriculo_id, tipo, total_creditos) select $1, id, 'inscricao', 999 from curriculos where semestre='2027/1' returning total_creditos, jsonb_array_length(disciplinas) n", [uid]);
  ok(notif.total_creditos === 20 && notif.n === 5, `cobrança recalculada pelo banco: ${notif.total_creditos} créditos, ${notif.n} disciplinas`);
  const notif2 = "insert into notificacoes_cobranca (aluno_id, curriculo_id, tipo, total_creditos) select $1, id, $2, 0 from curriculos where semestre='2027/1'";
  ok(/já foi confirmada/.test(await tenta(notif2, [uid, "inscricao"]) || ""), "segunda inscrição recusada (deve ser atualização)");
  ok(/fechamento/.test(await tenta(notif2, [uid, "fechamento"]) || ""), "aluno não envia notificação de fechamento");
  ok(await tenta(notif2, [uid, "atualizacao"]) === null, "atualização da cobrança aceita");
  ok(/secretaria/.test(await tenta("select encerrar_periodo(id) from curriculos where semestre='2027/1'") || ""), "aluno não encerra o período");
  const eCurso2 = await tenta("insert into cursos (nome, creditos) values ('Hack', 1)");
  ok(/row-level security/.test(eCurso2 || ""), "aluno não altera cursos: " + eCurso2);
  const perfis = await q("select papel, count(*)::int n from perfis group by papel order by papel");
  ok(perfis.find(p => p.papel === "aluno")?.n === 1, "aluno só enxerga o próprio perfil entre os alunos: " + JSON.stringify(perfis));
});

await como("elisa@example.com", async uid => {
  const e = await tenta(inserir, [uid, es101, "optativa"]);
  ok(/lotada/.test(e || ""), "61º aluno recusado (turma lotada): " + e);
});

await como("gabriela@example.com", async uid => {
  // ES104 vai ser cancelada (2 alunos) e ES103 vai ocorrer: a optativa deve assumir o lugar da obrigatória
  ok(await tenta(inserir, [uid, es104, "obrigatoria"]) === null, "Gabriela: obrigatória em ES104");
  ok(await tenta(inserir, [uid, es103, "optativa"]) === null, "Gabriela: optativa em ES103");
});

await como("ana.ribeiro@example.com", async uid => {
  const mats = await q("select oferta_id from matriculas");
  const minhasOfertas = (await q("select id from ofertas where professor_id=$1", [uid])).map(o => String(o.id));
  ok(mats.length > 0 && mats.every(m => minhasOfertas.includes(String(m.oferta_id))), `professor só vê matrículas das suas turmas (${mats.length})`);
  const alunos = await q("select count(*)::int n from perfis where papel='aluno'");
  ok(alunos[0].n === 62, `professor vê só os alunos das suas turmas (${alunos[0].n})`);
});

await como("secretaria@example.com", async () => {
  ok(await tenta("insert into cursos (nome, creditos) values ('Sistemas de Informação', 200)") === null, "secretaria cria curso");
  ok(await tenta("update matriculas set status='cancelada' where oferta_id=$1", [calc]) === null, "secretaria altera matrícula de semestre encerrado");
  const todas = await q("select count(*)::int n from matriculas");
  ok(todas[0].n === 77, "secretaria vê todas as matrículas: " + todas[0].n);
  ok(/só muda ao encerrar/.test(await tenta("update ofertas set status='ativa' where id=$1", [es107]) || ""), "status da disciplina não muda fora do encerramento");
  ok(/precisa ser um professor/.test(await tenta("update ofertas set professor_id=$1 where id=$2", [elisaId, es107]) || ""), "aluno não pode ser responsável por disciplina");
  const [{ encerrar_periodo: r }] = await q("select encerrar_periodo(id) from curriculos where semestre='2027/1'");
  ok(r.ativas === 3 && r.canceladas === 5, `encerramento: ${r.ativas} ativas e ${r.canceladas} canceladas (esperado 3 e 5)`);
  ok(r.promovidas === 1, "optativa promovida no lugar da obrigatória cancelada: " + r.promovidas);
  ok(r.notificadas === 65, "notificação de fechamento para cada aluno do semestre: " + r.notificadas);
  const [g] = await q("select m.tipo, m.promovida from matriculas m join perfis p on p.id=m.aluno_id where p.email='gabriela@example.com' and m.oferta_id=$1", [es103]);
  ok(g.tipo === "obrigatoria" && g.promovida === true, "matrícula de Gabriela em ES103 virou obrigatória (promovida)");
  const [d] = await q("select n.total_creditos from notificacoes_cobranca n join perfis p on p.id=n.aluno_id where p.email='diego@example.com' and n.tipo='fechamento' and n.curriculo_id=(select id from curriculos where semestre='2027/1')");
  ok(d.total_creditos === 12, "Diego cobrado no fechamento só pelo que vai cursar: " + d.total_creditos + " créditos");
  const [o104] = await q("select status, ocupadas_final from ofertas where id=$1", [es104]);
  ok(o104.status === "cancelada" && o104.ocupadas_final === 2, "ES104 cancelada guardando 2 inscritos");
  const [cur] = await q("select status, fim_matricula = hoje() antecipado from curriculos where semestre='2027/1'");
  ok(cur.status === "encerrado" && cur.antecipado, "currículo encerrado com o fim antecipado para hoje");
  const [ativasCanc] = await q("select count(*)::int n from matriculas m join ofertas o on o.id=m.oferta_id where o.status='cancelada' and m.status='ativa'");
  ok(ativasCanc.n === 0, "nenhuma matrícula ativa sobra em disciplina cancelada");
  ok(/período aberto/.test(await tenta("select encerrar_periodo(id) from curriculos where semestre='2027/1'") || ""), "não encerra duas vezes");
});

await como("", async () => {
  const r = await q("select count(*)::int n from cursos");
  const p = await q("select count(*)::int n from perfis");
  ok(r[0].n === 0 && p[0].n === 0, "usuário logado sem perfil não lê cursos nem perfis");
});

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
