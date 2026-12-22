# Edifício Ativo

Aplicação web académica para centralizar a gestão administrativa, financeira e comunicacional de condomínios. O sistema separa os acessos de administrador e condómino e disponibiliza uma API REST para as operações principais.

## Funcionalidades

- autenticação com perfis de administrador e condómino;
- gestão de condomínios, frações e condóminos;
- emissão e acompanhamento de quotas;
- registo de pagamentos, despesas e recibos em PDF;
- publicação de avisos;
- registo e acompanhamento de ocorrências;
- gestão de reuniões, presenças e pontos da ordem de trabalhos.

## Tecnologias

- Backend: Node.js, Express e Sequelize;
- Base de dados: PostgreSQL;
- Frontend: HTML, CSS e JavaScript;
- Autenticação: JWT e bcrypt;
- Ficheiros: PDFKit e Multer.

## Estrutura

```text
edificio-ativo/
├── backend/     # API REST, modelos, controladores e rotas
└── frontend/    # páginas e scripts para administrador e condómino
```

## Execução local

### 1. Configurar o PostgreSQL

Cria uma base de dados vazia para o projeto. As tabelas são sincronizadas pelo Sequelize quando o backend arranca.

### 2. Configurar o backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Preenche primeiro as variáveis de `.env`, sobretudo os dados de ligação ao PostgreSQL e `JWT_SECRET`.

A API fica disponível, por omissão, em `http://localhost:5000/api`.

### 3. Servir o frontend

O frontend deve ser servido por um servidor HTTP local na porta `3000`, por exemplo:

```bash
cd frontend
python3 -m http.server 3000
```

Depois abre `http://localhost:3000` no navegador.

## Testes

```bash
cd backend
npm test
```

Os testes usam uma base de dados SQLite em memória e não precisam do PostgreSQL.

## Notas

Este projeto foi desenvolvido em contexto académico e está preparado para execução local. A sincronização da base de dados usa `sequelize.sync({ alter: true })`, não um sistema formal de migrações. Antes de uma utilização em produção seria necessário reforçar permissões, validações, gestão de ficheiros e configuração de alojamento.

