from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_session
from ..fit import compare
from ..models import Job, Skill, Status
from ..schemas import FitOut, JobCreate, JobOut, StatusChange

router = APIRouter(prefix="/api/jobs", tags=["jobs"])

SessionDep = Annotated[Session, Depends(get_session)]


def _get_or_404(session: Session, job_id: int) -> Job:
    job = session.get(Job, job_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found. It may have been removed.")
    return job


@router.get("", response_model=list[JobOut])
def list_jobs(
    session: SessionDep, status_filter: Annotated[Status | None, Query(alias="status")] = None
):
    query = select(Job).order_by(Job.created_at.desc(), Job.id.desc())
    if status_filter is not None:
        query = query.where(Job.status == status_filter)
    return session.scalars(query).all()


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, session: SessionDep):
    return _get_or_404(session, job_id)


@router.get("/{job_id}/fit", response_model=FitOut)
def job_fit(job_id: int, session: SessionDep):
    """Which of the job's stack you know (matches) and which you don't yet (gaps)."""
    job = _get_or_404(session, job_id)
    fit = compare(job.stack, session.scalars(select(Skill.name)))
    return FitOut(matches=fit.matches, gaps=fit.gaps, total=len(fit.matches) + len(fit.gaps))


def _fields(payload: JobCreate) -> dict:
    data = payload.model_dump()
    data["source_url"] = str(payload.source_url) if payload.source_url else None
    return data


def _commit(session: Session) -> None:
    """Commit, turning a repeated posting link (FR-06) into a 409 the user can act on."""
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        if "jobs_source_url_unique" in str(exc.orig):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "You're already tracking a job with this link.",
            ) from exc
        raise


@router.post("", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(payload: JobCreate, session: SessionDep):
    job = Job(**_fields(payload))
    session.add(job)
    _commit(session)
    session.refresh(job)
    return job


@router.put("/{job_id}", response_model=JobOut)
def edit_job(job_id: int, payload: JobCreate, session: SessionDep):
    """Replace the job's details. Status and the applied date only change through /status."""
    job = _get_or_404(session, job_id)
    for field, value in _fields(payload).items():
        setattr(job, field, value)
    _commit(session)
    session.refresh(job)
    return job


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(job_id: int, session: SessionDep) -> None:
    session.delete(_get_or_404(session, job_id))
    session.commit()


@router.patch("/{job_id}/status", response_model=JobOut)
def change_status(job_id: int, payload: StatusChange, session: SessionDep):
    job = _get_or_404(session, job_id)
    job.status = payload.status
    # FR-05: record when you applied; going back to "to do" clears it.
    if payload.status == Status.applied and job.applied_on is None:
        job.applied_on = date.today()
    elif payload.status == Status.todo:
        job.applied_on = None
    session.commit()
    session.refresh(job)
    return job
