from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_session
from ..models import Skill
from ..schemas import SkillsOut, SkillsUpdate

router = APIRouter(prefix="/api/skills", tags=["skills"])

SessionDep = Annotated[Session, Depends(get_session)]


def _names(session: Session) -> list[str]:
    return list(session.scalars(select(Skill.name).order_by(func.lower(Skill.name))))


@router.get("", response_model=SkillsOut)
def get_skills(session: SessionDep):
    """Your skills in alphabetical order."""
    return SkillsOut(names=_names(session))


@router.put("", response_model=SkillsOut)
def replace_skills(payload: SkillsUpdate, session: SessionDep):
    """Save the whole list: new names are added, missing ones removed, spellings updated."""
    wanted = {name.lower(): name for name in payload.names}
    for skill in session.scalars(select(Skill)).all():
        name = wanted.pop(skill.name.lower(), None)
        if name is None:
            session.delete(skill)
        else:
            skill.name = name
    session.add_all(Skill(name=name) for name in wanted.values())
    session.commit()
    return SkillsOut(names=_names(session))
