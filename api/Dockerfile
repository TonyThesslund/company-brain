# API image for local development and demos (docker compose, see compose.yaml).
# Build context is the repository root, so the image can include the migrations.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app/api

# Install dependencies first, so code changes don't reinstall them
COPY api/pyproject.toml ./
COPY api/app ./app
RUN pip install .

COPY api/migrations ./migrations

# Run as a non-root user
RUN useradd --create-home --uid 1000 app
USER app

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
