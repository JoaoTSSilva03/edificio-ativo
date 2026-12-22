process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-de-teste';
process.env.TZ = 'Europe/Lisbon';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../src/app');
const { sequelize, Condomino } = require('../src/models');
const atribuirCondominosAntigos = require('../src/utils/atribuirCondominosAntigos');

let servidor, base;
const ctx = {};

async function pedir(metodo, url, { token, corpo } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (corpo instanceof FormData) body = corpo;
  else if (corpo) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(corpo); }
  const r = await fetch(base + url, { method: metodo, headers, body });
  const tipo = r.headers.get('content-type') || '';
  return { status: r.status, dados: tipo.includes('json') ? await r.json() : await r.text() };
}

const registarAdmin = (n) => pedir('POST', '/auth/register', {
  corpo: { nome: `Admin ${n}`, email: `admin${n}@teste.pt`, password: 'password1', nif: `10000000${n}` }
});
const criarCondominio = (token, n) => pedir('POST', '/condominios', {
  token,
  corpo: {
    nome: `Prédio ${n}`, morada: 'Rua A', codigo_postal: '1000-001', localidade: 'Lisboa',
    nif_condominio: `50000000${n}`, valor_base_mensal: 500
  }
});
const criarCondomino = (token, n) => pedir('POST', '/condominos', {
  token,
  corpo: { nome: `Condómino ${n}`, email: `c${n}@teste.pt`, password: 'password1', nif: `20000000${n}` }
});
const entrar = async (email) =>
  (await pedir('POST', '/auth/login', { corpo: { email, password: 'password1' } })).dados.token;

// Dois administradores, cada um com um condomínio, um condómino e uma fracção
before(async () => {
  await sequelize.sync({ force: true });
  servidor = app.listen(0);
  await new Promise(ok => servidor.once('listening', ok));
  base = `http://localhost:${servidor.address().port}/api`;

  for (const n of [1, 2]) {
    const token = (await registarAdmin(n)).dados.token;
    const condominio = (await criarCondominio(token, n)).dados.condominio;
    const condomino = (await criarCondomino(token, n)).dados.condomino;
    const fracao = (await pedir('POST', '/fracoes', {
      token,
      corpo: { condominio_id: condominio.id, condomino_id: condomino.id, designacao: 'A', tipologia: 'apartamento', permilagem: 150 }
    })).dados.fracao;
    ctx[n] = { token, condominio, condomino, fracao, tokenCondomino: await entrar(`c${n}@teste.pt`) };
  }
});

after(async () => {
  servidor.close();
  servidor.closeAllConnections();
  await sequelize.close();
});

test('login com password errada devolve 401 com mensagem', async () => {
  const r = await pedir('POST', '/auth/login', { corpo: { email: 'admin1@teste.pt', password: 'errada' } });
  assert.equal(r.status, 401);
  assert.match(r.dados.erro, /incorrectos/);
});

test('o mesmo email não serve para administrador e condómino', async () => {
  const comoAdmin = await pedir('POST', '/auth/register', {
    corpo: { nome: 'X', email: 'c1@teste.pt', password: 'password1', nif: '300000001' }
  });
  assert.equal(comoAdmin.status, 409);
  const comoCondomino = await pedir('POST', '/condominos', {
    token: ctx[1].token,
    corpo: { nome: 'X', email: 'admin2@teste.pt', password: 'password1', nif: '300000002' }
  });
  assert.equal(comoCondomino.status, 409);
});

test('um administrador não vê, altera nem elimina condóminos de outro', async () => {
  const { token } = ctx[2];
  const id = ctx[1].condomino.id;
  const lista = await pedir('GET', '/condominos', { token });
  assert.deepEqual(lista.dados.map(c => c.id), [ctx[2].condomino.id]);
  assert.equal((await pedir('PUT', `/condominos/${id}`, { token, corpo: { email: 'roubado@teste.pt' } })).status, 404);
  assert.equal((await pedir('DELETE', `/condominos/${id}`, { token })).status, 404);
  assert.equal((await pedir('PUT', `/fracoes/${ctx[2].fracao.id}`, { token, corpo: { condomino_id: id } })).status, 404);
});

test('o administrador continua a gerir os seus condóminos sem fracção', async () => {
  const { token } = ctx[1];
  const novo = (await criarCondomino(token, 3)).dados.condomino;
  const lista = await pedir('GET', '/condominos', { token });
  assert.ok(lista.dados.some(c => c.id === novo.id));
  assert.equal((await pedir('PUT', `/condominos/${novo.id}`, { token, corpo: { nome: 'Novo nome' } })).dados.condomino.nome, 'Novo nome');
  assert.equal((await pedir('DELETE', `/condominos/${novo.id}`, { token })).status, 200);
});

test('condóminos antigos são atribuídos ao administrador da fracção', async () => {
  await Condomino.update({ administrador_id: null }, { where: { id: ctx[1].condomino.id } });
  await atribuirCondominosAntigos();
  const c = await Condomino.findByPk(ctx[1].condomino.id);
  assert.equal(c.administrador_id, ctx[1].condominio.administrador_id);
});

test('um condómino não consulta dados de outro condomínio', async () => {
  const token = ctx[2].tokenCondomino;
  const { condominio, fracao } = ctx[1];
  for (const url of [`/avisos/condominio/${condominio.id}`, `/reunioes/condominio/${condominio.id}`, `/quotas/fracao/${fracao.id}`]) {
    assert.equal((await pedir('GET', url, { token })).status, 404, url);
  }
  assert.equal((await pedir('GET', `/quotas/fracao/${ctx[2].fracao.id}`, { token })).status, 200);
  assert.equal((await pedir('GET', `/avisos/condominio/${ctx[2].condominio.id}`, { token })).status, 200);
});

test('um administrador não reporta ocorrências como condómino', async () => {
  const r = await pedir('POST', '/ocorrencias', {
    token: ctx[1].token, corpo: { condominio_id: ctx[1].condominio.id, titulo: 'T', descricao: 'D' }
  });
  assert.equal(r.status, 403);
});

test('emissão de quotas: valor, vencimento, repetição e mês inválido', async () => {
  const { token, condominio } = ctx[1];
  const url = `/quotas/emitir/${condominio.id}`;
  const r = await pedir('POST', url, { token, corpo: { mes: 7, ano: 2026 } });
  assert.equal(r.status, 201);
  assert.equal(Number(r.dados.quotas[0].valor), 75);
  assert.equal(r.dados.quotas[0].data_vencimento, '2026-07-31');
  assert.equal((await pedir('POST', url, { token, corpo: { mes: 7, ano: 2026 } })).status, 409);
  assert.equal((await pedir('POST', url, { token, corpo: { mes: 13, ano: 2026 } })).status, 400);
});

test('reuniões: acesso, privacidade dos emails e acta protegida', async () => {
  const { token, tokenCondomino, condominio } = ctx[1];
  const criada = await pedir('POST', '/reunioes', {
    token, corpo: { condominio_id: condominio.id, titulo: 'Assembleia', data_reuniao: '2026-09-01T18:00:00Z', local: 'Átrio', pontos: ['Contas', 'Obras'] }
  });
  assert.equal(criada.status, 201);
  const { id, pontos } = criada.dados.reuniao;
  assert.equal(pontos.length, 2);

  assert.equal((await pedir('POST', `/reunioes/${id}/presenca`, { token: tokenCondomino, corpo: {} })).status, 200);
  assert.equal((await pedir('GET', `/reunioes/${id}`, { token: ctx[2].token })).status, 404);
  assert.equal((await pedir('GET', `/reunioes/${id}`, { token: ctx[2].tokenCondomino })).status, 404);
  assert.equal((await pedir('GET', `/reunioes/${id}`, { token: tokenCondomino })).dados.presencas[0].condomino.email, undefined);
  assert.equal((await pedir('GET', `/reunioes/${id}`, { token })).dados.presencas[0].condomino.email, 'c1@teste.pt');

  await pedir('PUT', `/reunioes/${id}/acta`, { token, corpo: { decisoes: [{ ponto_id: pontos[0].id, decisao: 'Aprovado' }] } });
  assert.equal((await pedir('PUT', `/reunioes/${id}`, { token, corpo: { pontos: ['Outro'] } })).status, 400);
  assert.equal((await pedir('GET', `/reunioes/${id}`, { token })).dados.pontos[0].decisao, 'Aprovado');
});

test('comprovativos só são acessíveis ao administrador do condomínio', async () => {
  const { token, condominio } = ctx[1];
  const formulario = (nome, tipo) => {
    const f = new FormData();
    f.append('condominio_id', condominio.id);
    f.append('descricao', 'Limpeza'); f.append('categoria', 'limpeza');
    f.append('valor', '50'); f.append('data_despesa', '2026-07-01');
    f.append('comprovativo', new Blob(['%PDF-teste'], { type: tipo }), nome);
    return f;
  };
  const criada = await pedir('POST', '/despesas', { token, corpo: formulario('a.pdf', 'application/pdf') });
  assert.equal(criada.status, 201);
  const { id, comprovativo_url } = criada.dados.despesa;
  const ficheiro = path.join(__dirname, '..', comprovativo_url);

  assert.equal((await pedir('GET', `/despesas/${id}/comprovativo`, { token })).dados, '%PDF-teste');
  assert.equal((await pedir('GET', `/despesas/${id}/comprovativo`, { token: ctx[2].token })).status, 404);
  assert.equal((await fetch(base.replace('/api', '') + comprovativo_url)).status, 404);
  assert.equal((await pedir('POST', '/despesas', { token, corpo: formulario('a.html', 'text/html') })).status, 400);

  await pedir('PUT', `/despesas/${id}`, { token, corpo: { descricao: 'Limpeza geral' } });
  assert.ok(fs.existsSync(ficheiro));
  assert.equal((await pedir('DELETE', `/despesas/${id}`, { token })).status, 200);
  await new Promise(ok => setTimeout(ok, 100));
  assert.ok(!fs.existsSync(ficheiro));
});

test('demasiados logins falhados são bloqueados', async () => {
  let ultimo;
  for (let i = 0; i < 11; i++) {
    ultimo = await pedir('POST', '/auth/login', { corpo: { email: 'x@teste.pt', password: 'errada' } });
  }
  assert.equal(ultimo.status, 429);
});
