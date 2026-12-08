from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser
from app.db.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectRead, ProjectUpdate
from app.services import project_service

router = APIRouter(prefix="/projects", tags=["projects"])


def _get_project_or_404(db: Session, project_id: int, user_id: int) -> Project:
    project = project_service.get_project(db, project_id, user_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Projeto não encontrado",
        )
    return project


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    return project_service.create_project(db, current_user.id, project_in)


@router.get("", response_model=list[ProjectRead])
def list_projects(
    current_user: CurrentUser,
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    return project_service.list_projects(db, current_user.id, skip, limit)


@router.get("/{project_id}", response_model=ProjectRead)
def read_project(
    project_id: int,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    return _get_project_or_404(db, project_id, current_user.id)


@router.patch("/{project_id}", response_model=ProjectRead)
def update_project(
    project_id: int,
    project_in: ProjectUpdate,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id, current_user.id)
    return project_service.update_project(db, project, project_in)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id, current_user.id)
    project_service.delete_project(db, project)