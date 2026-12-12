from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

from .cleaning import clean_names
from .models import Setup, Status

Text120 = Annotated[str, Field(min_length=1, max_length=120)]


class JobCreate(BaseModel):
    title: Text120
    company: Text120
    location: Annotated[str | None, Field(max_length=120)] = None
    setup: Setup = Setup.unknown
    pay_min: Annotated[int | None, Field(ge=0, le=10_000_000)] = None
    pay_max: Annotated[int | None, Field(ge=0, le=10_000_000)] = None
    stack: list[str] = Field(default_factory=list)
    source_url: HttpUrl | None = None
    notes: Annotated[str | None, Field(max_length=5000)] = None

    @field_validator("title", "company", mode="before")
    @classmethod
    def strip_required(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("location", "notes", "source_url", mode="before")
    @classmethod
    def blank_to_none(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip() or None
        return value

    @field_validator("stack")
    @classmethod
    def clean_stack(cls, items: list[str]) -> list[str]:
        """FR-07: trim, drop blanks and case-insensitive duplicates, keep the first spelling."""
        cleaned = clean_names(items)
        if len(cleaned) > 30:
            raise ValueError("Keep the stack to 30 items or fewer")
        return cleaned

    @model_validator(mode="after")
    def pay_range(self) -> JobCreate:
        if self.pay_min is not None and self.pay_max is not None and self.pay_min > self.pay_max:
            raise ValueError("The minimum pay can't be more than the maximum")
        return self


class SkillsUpdate(BaseModel):
    names: list[str]

    @field_validator("names")
    @classmethod
    def clean(cls, items: list[str]) -> list[str]:
        cleaned = clean_names(items)
        if len(cleaned) > 100:
            raise ValueError("Keep your skills list to 100 or fewer")
        return cleaned


class SkillsOut(BaseModel):
    names: list[str]


class FitOut(BaseModel):
    """How a job's stack compares with your skills. `total` is 0 when no stack is listed."""

    matches: list[str]
    gaps: list[str]
    total: int


class StatusChange(BaseModel):
    status: Status


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    company: str
    location: str | None
    setup: Setup
    pay_min: int | None
    pay_max: int | None
    stack: list[str]
    source_url: str | None
    status: Status
    applied_on: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
