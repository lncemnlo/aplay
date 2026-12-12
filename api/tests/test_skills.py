import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def save(client, *names):
    return client.put("/api/skills", json={"names": list(names)})


def test_starts_empty(client):
    response = client.get("/api/skills")
    assert response.status_code == 200
    assert response.json() == {"names": []}


def test_saves_a_cleaned_list_in_alphabetical_order(client):
    response = save(client, " React ", "python", "", "REACT", "FastAPI")
    assert response.status_code == 200
    assert response.json() == {"names": ["FastAPI", "python", "React"]}
    assert client.get("/api/skills").json() == response.json()


def test_replacing_removes_missing_skills_and_updates_spelling(client):
    save(client, "react", "Java", "C#")
    assert save(client, "React", "C#", "Angular").json() == {"names": ["Angular", "C#", "React"]}


def test_an_empty_list_clears_the_skills(client):
    save(client, "React")
    assert save(client).json() == {"names": []}


def test_refuses_more_than_100_skills(client):
    response = save(client, *[f"skill {n}" for n in range(101)])
    assert response.status_code == 422
    assert response.json()["message"] == "Keep your skills list to 100 or fewer"


def test_the_database_refuses_the_same_skill_in_another_case(session):
    session.execute(text("INSERT INTO skills (name) VALUES ('React')"))
    with pytest.raises(IntegrityError, match="skills_name_unique"):
        session.execute(text("INSERT INTO skills (name) VALUES ('REACT')"))
