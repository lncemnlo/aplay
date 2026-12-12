from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import (
    ARRAY,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    Index,
    Integer,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class Setup(StrEnum):
    onsite = "onsite"
    hybrid = "hybrid"
    remote = "remote"
    unknown = "unknown"


class Status(StrEnum):
    todo = "todo"
    applied = "applied"
    interview = "interview"
    offer = "offer"
    rejected = "rejected"
    skipped = "skipped"


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    company: Mapped[str] = mapped_column(String(120))
    location: Mapped[str | None] = mapped_column(String(120))
    setup: Mapped[Setup] = mapped_column(
        Enum(Setup, name="job_setup", values_callable=lambda e: [m.value for m in e]),
        default=Setup.unknown,
    )
    # Whole pesos per month (FR-02).
    pay_min: Mapped[int | None] = mapped_column(Integer)
    pay_max: Mapped[int | None] = mapped_column(Integer)
    stack: Mapped[list[str]] = mapped_column(ARRAY(String(60)), default=list)
    source_url: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[Status] = mapped_column(
        Enum(Status, name="job_status", values_callable=lambda e: [m.value for m in e]),
        default=Status.todo,
    )
    applied_on: Mapped[date | None] = mapped_column(Date)
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        CheckConstraint("length(trim(title)) > 0", name="title_not_blank"),
        CheckConstraint("length(trim(company)) > 0", name="company_not_blank"),
        CheckConstraint("pay_min IS NULL OR pay_min >= 0", name="pay_min_not_negative"),
        CheckConstraint(
            "pay_min IS NULL OR pay_max IS NULL OR pay_min <= pay_max", name="pay_range_order"
        ),
        CheckConstraint("cardinality(stack) <= 30", name="stack_max_30"),
        # FR-06: a posting link can only be tracked once.
        Index("jobs_source_url_unique", "source_url", unique=True),
        Index("jobs_status_idx", "status"),
    )


class Skill(Base):
    """One thing the job seeker knows, e.g. "React" or "PostgreSQL" (F5)."""

    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(60))

    __table_args__ = (
        CheckConstraint("length(trim(name)) > 0", name="skill_name_not_blank"),
        # "react" and "React" are the same skill.
        Index("skills_name_unique", text("lower(name)"), unique=True),
    )
