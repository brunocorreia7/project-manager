# Frontend Projeto

Aplicação React + TypeScript para cadastro, autenticação e gerenciamento de projetos. As ações usam `fetch` e atualizam a interface sem recarregar a página.

## Iniciar

Em um terminal, inicie a API na pasta `project-manager-api`:

```powershell
uvicorn app.main:app --reload --port 8002 --env-file ..\.env
```

Em outro terminal, inicie o frontend:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Abra `http://localhost:5173`. O frontend usa `http://127.0.0.1:8002` como endereço padrão da API. Para trocar, crie um arquivo `.env` baseado em `.env.example` com `VITE_API_URL` e reinicie o Vite.

## Telas e ações

- Entrar e criar conta.
- Visão geral dos projetos, com busca.
- Criar, editar e excluir projetos.
- Consultar projetos e perfil com autenticação Bearer.

O backend permite CORS para `localhost:5173` e `127.0.0.1:5173`.
