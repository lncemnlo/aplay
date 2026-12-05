from datetime import date

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def job(**overrides):
    data = {
        "title": "Junior Full-Stack Developer",
        "company": "Proseso Consulting",
        "location": "Makati",
        "setup": "hybrid",
        "pay_min": 30000,
        "pay_max": 45000,
        "stack": ["TypeScript", "React", "FastAPI", "PostgreSQL"],
        "source_url": "https://ph.jobstreet.com/job/96174503",
    }
    return data | overrides


def test_creates_a_job_as_todo_and_reads_it_back(client):
    response = client.post("/api/jobs", json=job(title="  Junior Full-Stack Developer  "))

    assert response.status_code == 201
    created = response.json()
    assert created["title"] == "Junior Full-Stack Developer"
    assert created["status"] == "todo"
    assert created["applied_on"] is None

    fetched = client.get(f"/api/jobs/{created['id']}").json()
    assert fetched == created


def test_cleans_the_stack(client):
    created = client.post(
        "/api/jobs", json=job(stack=[" React ", "react", "", "Next.js", "REACT"])
    ).json()

    assert created["stack"] == ["React", "Next.js"]


@pytest.mark.parametrize(
    ("overrides", "field", "message"),
    [
        ({"title": "   "}, "title", "Enter the job title."),
        ({"company": ""}, "company", "Enter the company name."),
        (
            {"pay_min": 50000, "pay_max": 30000},
            "form",
            "The minimum pay can't be more than the maximum",
        ),
        ({"setup": "on-site"}, "setup", None),
        ({"source_url": "not a link"}, "source_url", None),
    ],
)
def test_rejects_invalid_jobs_with_readable_messages(client, overrides, field, message):
    response = client.post("/api/jobs", json=job(**overrides))

    assert response.status_code == 422
    body = response.json()
    assert field in body["errors"]
    if message:
        assert body["errors"][field] == message
        assert body["message"] == message


def test_refuses_the_same_posting_link_twice(client):
    assert client.post("/api/jobs", json=job()).status_code == 201

    response = client.post("/api/jobs", json=job(title="Same posting, pasted again"))

    assert response.status_code == 409
    assert response.json()["message"] == "You're already tracking a job with this link."


def test_jobs_without_a_link_are_not_duplicates(client):
    assert client.post("/api/jobs", json=job(source_url=None)).status_code == 201
    assert client.post("/api/jobs", json=job(source_url="")).status_code == 201


def test_lists_newest_first_and_filters_by_status(client):
    first = client.post("/api/jobs", json=job(source_url=None, title="First")).json()
    second = client.post("/api/jobs", json=job(source_url=None, title="Second")).json()
    client.patch(f"/api/jobs/{first['id']}/status", json={"status": "applied"})

    assert [j["title"] for j in client.get("/api/jobs").json()] == ["Second", "First"]
    applied = client.get("/api/jobs", params={"status": "applied"}).json()
    assert [j["id"] for j in applied] == [first["id"]]
    assert second["id"] not in [j["id"] for j in applied]


def test_applying_records_the_date_and_going_back_to_todo_clears_it(client):
    created = client.post("/api/jobs", json=job()).json()

    applied = client.patch(f"/api/jobs/{created['id']}/status", json={"status": "applied"}).json()
    assert applied["applied_on"] == date.today().isoformat()

    interview = client.patch(
        f"/api/jobs/{created['id']}/status", json={"status": "interview"}
    ).json()
    assert interview["applied_on"] == applied["applied_on"]

    back = client.patch(f"/api/jobs/{created['id']}/status", json={"status": "todo"}).json()
    assert back["applied_on"] is None


def test_unknown_job_and_unknown_status(client):
    assert client.get("/api/jobs/999").json() == {
        "message": "Job not found. It may have been removed."
    }
    created = client.post("/api/jobs", json=job()).json()
    response = client.patch(f"/api/jobs/{created['id']}/status", json={"status": "ghosted"})
    assert response.status_code == 422


def test_edits_a_job_and_keeps_its_status(client):
    created = client.post("/api/jobs", json=job()).json()
    applied = client.patch(f"/api/jobs/{created['id']}/status", json={"status": "applied"}).json()

    response = client.put(
        f"/api/jobs/{created['id']}",
        json=job(title="  Junior Backend Developer ", pay_max=50000, stack=["Python", "python"]),
    )

    assert response.status_code == 200
    edited = response.json()
    assert edited["title"] == "Junior Backend Developer"
    assert edited["pay_max"] == 50000
    assert edited["stack"] == ["Python"]
    # Status and the applied date only change through PATCH /status.
    assert edited["status"] == "applied"
    assert edited["applied_on"] == applied["applied_on"]
    assert client.get(f"/api/jobs/{created['id']}").json() == edited


def test_editing_uses_the_same_rules_as_adding(client):
    created = client.post("/api/jobs", json=job()).json()

    response = client.put(f"/api/jobs/{created['id']}", json=job(company="  "))

    assert response.status_code == 422
    assert response.json()["errors"]["company"] == "Enter the company name."
    assert client.get(f"/api/jobs/{created['id']}").json()["company"] == "Proseso Consulting"


def test_editing_can_clear_optional_fields_and_keep_its_own_link(client):
    created = client.post("/api/jobs", json=job(notes="Ask about the HMO")).json()

    edited = client.put(f"/api/jobs/{created['id']}", json=job(notes="  ", location="")).json()

    assert edited["notes"] is None
    assert edited["location"] is None
    assert edited["source_url"] == created["source_url"]  # saving its own link isn't a duplicate


def test_editing_to_another_jobs_link_is_refused(client):
    client.post("/api/jobs", json=job(source_url="https://ph.jobstreet.com/job/1"))
    second = client.post("/api/jobs", json=job(source_url="https://ph.jobstreet.com/job/2")).json()

    response = client.put(
        f"/api/jobs/{second['id']}", json=job(source_url="https://ph.jobstreet.com/job/1")
    )

    assert response.status_code == 409
    assert response.json()["message"] == "You're already tracking a job with this link."
    assert client.get(f"/api/jobs/{second['id']}").json()["source_url"].endswith("/job/2")


def test_deletes_a_job(client):
    created = client.post("/api/jobs", json=job()).json()

    assert client.delete(f"/api/jobs/{created['id']}").status_code == 204

    assert client.get(f"/api/jobs/{created['id']}").status_code == 404
    assert client.get("/api/jobs").json() == []
    # The link is free again once the job is gone.
    assert client.post("/api/jobs", json=job()).status_code == 201


def test_editing_or_deleting_an_unknown_job_is_not_found(client):
    assert client.put("/api/jobs/999", json=job()).status_code == 404
    assert client.delete("/api/jobs/999").status_code == 404


def test_the_database_enforces_the_pay_range(session):
    with pytest.raises(IntegrityError):
        session.execute(
            text(
                "INSERT INTO jobs (title, company, setup, stack, status, pay_min, pay_max) "
                "VALUES ('Dev', 'Acme', 'remote', '{}', 'todo', 50000, 10000)"
            )
        )
    session.rollback()


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
