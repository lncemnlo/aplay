"""Fit check (F5): compare a job's stack with your skills. Plain functions, no database."""

from collections.abc import Iterable
from dataclasses import dataclass

# Other spellings seen in job posts → the one used for comparing. Only true synonyms belong
# here: "React Native" is not "React", and "AngularJS" is not "Angular".
ALIASES = {
    "react.js": "react",
    "reactjs": "react",
    "nextjs": "next.js",
    "next": "next.js",
    "node": "node.js",
    "nodejs": "node.js",
    "vue.js": "vue",
    "vuejs": "vue",
    "js": "javascript",
    "ts": "typescript",
    "postgres": "postgresql",
    "mssql": "sql server",
    "microsoft sql server": "sql server",
    "ms sql server": "sql server",
    "csharp": "c#",
    "golang": "go",
    "k8s": "kubernetes",
    "rest": "rest api",
    "rest apis": "rest api",
    "restful api": "rest api",
    "restful apis": "rest api",
    "tailwind": "tailwind css",
    "tailwindcss": "tailwind css",
    "amazon web services": "aws",
    "google cloud": "gcp",
    "google cloud platform": "gcp",
}


def normalize(name: str) -> str:
    """Lower case, single spaces, common spellings merged."""
    key = " ".join(name.lower().split())
    return ALIASES.get(key, key)


@dataclass(frozen=True)
class Fit:
    matches: list[str]
    gaps: list[str]


def compare(stack: Iterable[str], skills: Iterable[str]) -> Fit:
    """Split the job's stack into what you know and what you don't, in the posting's order."""
    known = {normalize(skill) for skill in skills}
    matches: list[str] = []
    gaps: list[str] = []
    seen: set[str] = set()
    for item in stack:
        key = normalize(item)
        if key in seen:  # "Postgres, PostgreSQL" in one posting counts once
            continue
        seen.add(key)
        (matches if key in known else gaps).append(item)
    return Fit(matches, gaps)
