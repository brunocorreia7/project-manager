# Project Manager

API para cadastro de usuários e gerenciamento de projetos, com frontend React e TypeScript. O frontend atualiza a tela sem recarregar a página.

## Funcionalidades

- Cadastro e login por e-mail e senha.
- Autenticação JWT Bearer.
- Perfil do usuário autenticado.
- CRUD de projetos com isolamento por proprietário.
- Busca de projetos no frontend.
- Endpoint de saúde da API e do banco.

## Estrutura

```text
.
├── app/
│   ├── core/       # configuração, segurança e dependências
│   ├── db/         # SQLAlchemy engine, sessões e base
│   ├── models/     # modelos User e Project
│   ├── routers/    # rotas de autenticação, usuários e projetos
│   ├── schemas/    # contratos Pydantic
│   ├── services/   # regras de negócio
│   └── main.py     # configuração do FastAPI e CORS
├── frontend/       # SPA React + TypeScript + Vite
├── tests/          # testes do backend
├── requirements.txt
└── requirements-dev.txt
```

## Requisitos

- Python 3.11 ou compatível com as dependências.
- Node.js e npm.

## Configuração local

Crie e ative um ambiente virtual, instale as dependências e prepare o arquivo de ambiente:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

O `.env` é local e ignorado pelo Git. `SECRET_KEY` deve ser uma chave aleatória forte com pelo menos 32 bytes. Para gerar uma em Python:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Substitua `SECRET_KEY` no `.env` pelo valor gerado. Não publique essa chave, senhas, tokens ou o banco SQLite.

## Executar

Inicie o backend na raiz do repositório:

```powershell
uvicorn app.main:app --reload --port 8002
```

- API: `http://127.0.0.1:8002`
- Swagger: `http://127.0.0.1:8002/docs`
- Frontend: `http://localhost:5173`

Em outro terminal, inicie o frontend:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

O frontend usa `http://127.0.0.1:8002` por padrão. Para mudar, defina `VITE_API_URL` em `frontend/.env` e reinicie o Vite. A variável `CORS_ORIGINS` no `.env` lista origens permitidas separadas por vírgula; por padrão são `http://localhost:5173` e `http://127.0.0.1:5173`.

## Endpoints

Rotas de projetos e `GET /users/me` exigem `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | Verifica API e banco. |
| `POST` | `/users` | Cadastra usuário (`name`, `email`, `password`). |
| `GET` | `/users/me` | Retorna usuário autenticado. |
| `POST` | `/auth/login` | Login OAuth2 por formulário; use o e-mail no campo `username`. |
| `POST` | `/projects` | Cria projeto. |
| `GET` | `/projects` | Lista projetos próprios; aceita `skip` e `limit`. |
| `GET` | `/projects/{project_id}` | Consulta projeto próprio. |
| `PATCH` | `/projects/{project_id}` | Atualiza campos enviados. |
| `DELETE` | `/projects/{project_id}` | Exclui projeto. |

O token JWT expira em 30 minutos por padrão. O banco SQLite local (`app.db`) é criado automaticamente no diretório atual do backend.

## Testes e build

```powershell
python -m pytest -q
cd frontend
npm.cmd run build
```

Os testes usam SQLite temporário e cobrem saúde, CORS, cadastro/login, autorização e operações dos projetos.

## Segurança e produção

- `.env`, banco local, caches, `node_modules`, builds e ambientes virtuais estão no `.gitignore`.
- O frontend guarda o JWT no `localStorage`; em produção com usuários reais, prefira cookies `HttpOnly` com HTTPS e proteção CSRF apropriada.
- Antes de publicar o serviço, configure CORS somente para o domínio real, HTTPS, limitação de tentativas de login, banco gerenciado e migrações (por exemplo, Alembic). O `create_all` atual é voltado ao desenvolvimento.
- Nunca coloque segredos em variáveis `VITE_*`: elas ficam visíveis no bundle do navegador.
