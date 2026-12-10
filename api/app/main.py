from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import create_pool
from app.routers import agreements, customers, guides, health, laptops


def create_app() -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        # wait=False: the API starts even if the database is down, and /api/health reports it.
        app.state.pool = create_pool(settings.database_url)
        app.state.pool.open(wait=False)
        yield
        app.state.pool.close()

    app = FastAPI(
        title="Company Brain API",
        version="0.1.0",
        lifespan=lifespan,
        # Nginx only forwards /api/ paths, so the docs live under /api too (docs/api.md).
        docs_url="/api/docs",
        redoc_url=None,
        openapi_url="/api/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    for module in (health, customers, laptops, agreements, guides):
        app.include_router(module.router, prefix="/api")
    return app


app = create_app()
