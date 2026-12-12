from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .routers import jobs, skills

app = FastAPI(title="Aplay API", version="0.1.0")

FIELD_LABELS = {"title": "job title", "company": "company name"}


def _message(error: dict) -> str:
    field = str(error["loc"][-1]) if error.get("loc") else ""
    if error.get("type") in {"string_too_short", "missing"} and field in FIELD_LABELS:
        return f"Enter the {FIELD_LABELS[field]}."
    return str(error.get("msg", "Invalid value")).removeprefix("Value error, ")


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    """FR-10: one readable message overall plus one per field."""
    errors: dict[str, str] = {}
    for error in exc.errors():
        loc = [str(part) for part in error.get("loc", []) if part != "body"]
        errors.setdefault(".".join(loc) or "form", _message(error))
    messages = list(errors.values())
    message = messages[0] if len(messages) == 1 else "Check the highlighted fields."
    return JSONResponse(status_code=422, content={"message": message, "errors": errors})


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"message": exc.detail})


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(jobs.router)
app.include_router(skills.router)
