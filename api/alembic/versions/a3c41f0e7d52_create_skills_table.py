"""create skills table

Revision ID: a3c41f0e7d52
Revises: d91bb67bf35c
Create Date: 2026-12-12 09:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a3c41f0e7d52"
down_revision: str | Sequence[str] | None = "d91bb67bf35c"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "skills",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.CheckConstraint("length(trim(name)) > 0", name="skill_name_not_blank"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("skills_name_unique", "skills", [sa.text("lower(name)")], unique=True)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("skills_name_unique", table_name="skills")
    op.drop_table("skills")
