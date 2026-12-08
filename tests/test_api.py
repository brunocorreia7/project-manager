def test_health_check(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_frontend_origin_is_allowed_by_cors(client):
    response = client.get("/health", headers={"Origin": "http://127.0.0.1:5173"})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5173"


def test_register_and_login(client):
    registration = client.post(
        "/users",
        json={"name": "Bruno", "email": "bruno@example.com", "password": "senha12345"},
    )
    assert registration.status_code == 201
    assert "hashed_password" not in registration.json()

    login = client.post(
        "/auth/login",
        data={"username": "bruno@example.com", "password": "senha12345"},
    )
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"
    assert login.json()["access_token"]


def test_duplicate_email_is_rejected(client, registered_user):
    response = client.post(
        "/users",
        json={"name": "Bruno 2", "email": "bruno@example.com", "password": "senha12345"},
    )

    assert response.status_code == 409


def test_projects_require_authentication(client):
    response = client.get("/projects")

    assert response.status_code == 401


def test_project_crud_and_user_isolation(client, auth_headers, registered_user):
    created = client.post(
        "/projects",
        headers=auth_headers,
        json={"name": "Projeto A", "description": "Descrição"},
    )
    assert created.status_code == 201
    project_id = created.json()["id"]

    listed = client.get("/projects", headers=auth_headers)
    assert listed.status_code == 200
    assert [project["id"] for project in listed.json()] == [project_id]

    updated = client.patch(
        f"/projects/{project_id}",
        headers=auth_headers,
        json={"name": "Projeto atualizado"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Projeto atualizado"

    # Outro usuário não pode consultar nem alterar o projeto do proprietário.
    client.post(
        "/users",
        json={"name": "Ana", "email": "ana@example.com", "password": "senha12345"},
    )
    other_login = client.post(
        "/auth/login",
        data={"username": "ana@example.com", "password": "senha12345"},
    )
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}

    assert client.get(f"/projects/{project_id}", headers=other_headers).status_code == 404

    deleted = client.delete(f"/projects/{project_id}", headers=auth_headers)
    assert deleted.status_code == 204
    assert client.get(f"/projects/{project_id}", headers=auth_headers).status_code == 404
