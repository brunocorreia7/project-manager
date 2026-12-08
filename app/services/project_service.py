from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


def create_project(db: Session, owner_id: int, project_in: ProjectCreate) -> Project:
    project = Project(**project_in.model_dump(), owner_id=owner_id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def list_projects(
    db: Session, owner_id: int, skip: int = 0, limit: int = 20
) -> list[Project]:
    stmt = (
        select(Project)
        .where(Project.owner_id == owner_id)
        .order_by(Project.id)
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(stmt))


def get_project(db: Session, project_id: int, owner_id: int) -> Project | None:
    """Busca o projeto SÓ se ele pertencer ao usuário."""
    stmt = select(Project).where(
        Project.id == project_id, Project.owner_id == owner_id
    )
    return db.scalar(stmt)


def update_project(db: Session, project: Project, project_in: ProjectUpdate) -> Project:
    # exclude_unset=True: só campos que o cliente realmente enviou
    for field, value in project_in.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return project


def delete_project(db: Session, project: Project) -> None:
    db.delete(project)
    db.commit()