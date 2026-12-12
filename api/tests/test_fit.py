import pytest

from aplay_api.fit import compare, normalize


@pytest.mark.parametrize(
    ("posting", "mine"),
    [
        ("ReactJS", "React"),
        ("Postgres", "postgresql"),
        ("RESTful  APIs", "REST API"),
        ("NodeJS", "node.js"),
    ],
)
def test_common_spellings_are_the_same_skill(posting, mine):
    assert normalize(posting) == normalize(mine)


@pytest.mark.parametrize(
    ("a", "b"),
    [("React Native", "React"), ("Java", "JavaScript"), ("AngularJS", "Angular"), ("C", "C#")],
)
def test_similar_names_stay_different(a, b):
    assert normalize(a) != normalize(b)


def test_compare_keeps_the_posting_order_and_spelling():
    fit = compare(["Postgres", "Docker", "ReactJS", "AWS"], ["React", "PostgreSQL"])
    assert fit.matches == ["Postgres", "ReactJS"]
    assert fit.gaps == ["Docker", "AWS"]


def test_a_repeated_skill_counts_once():
    assert compare(["Postgres", "PostgreSQL"], []).gaps == ["Postgres"]


def add_job(client, stack):
    body = {"title": "Junior Developer", "company": "Acme", "stack": stack}
    return client.post("/api/jobs", json=body).json()["id"]


def test_fit_endpoint_uses_the_saved_skills(client):
    job_id = add_job(client, ["TypeScript", "ReactJS", "Kubernetes"])
    client.put("/api/skills", json={"names": ["React", "TypeScript"]})

    response = client.get(f"/api/jobs/{job_id}/fit")

    assert response.status_code == 200
    assert response.json() == {
        "matches": ["TypeScript", "ReactJS"],
        "gaps": ["Kubernetes"],
        "total": 3,
    }


def test_fit_without_a_stack_is_empty(client):
    job_id = add_job(client, [])
    assert client.get(f"/api/jobs/{job_id}/fit").json() == {"matches": [], "gaps": [], "total": 0}


def test_fit_of_an_unknown_job_is_a_404(client):
    response = client.get("/api/jobs/999/fit")
    assert response.status_code == 404
    assert response.json()["message"] == "Job not found. It may have been removed."
