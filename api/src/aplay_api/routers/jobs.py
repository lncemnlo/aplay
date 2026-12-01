from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_session
from ..models import Job, Status
from ..schemas import JobCreate, JobOut, StatusChange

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


@router.post("", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(payload: JobCreate, session: SessionDep):
    data = payload.model_dump()
    data["source_url"] = str(payload.source_url) if payload.source_url else None
    job = Job(**data)
    session.add(job)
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
    session.refresh(job)
    return job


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
