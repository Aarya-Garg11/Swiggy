"""API tests run against a separate database (TEST_DATABASE_URL, e.g. campus_test).
They are skipped, not failed, when that database can't be reached."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import get_settings
from app.db import Base, get_db
from app.main import app
from app.seed import sync_catalog


@pytest.fixture(scope="session")
def test_sessionmaker():
    url = get_settings().test_database_url
    if url == get_settings().database_url:
        pytest.skip("TEST_DATABASE_URL must differ from DATABASE_URL (tests wipe it)")
    engine = create_engine(url, pool_pre_ping=True)
    try:
        engine.connect().close()
    except Exception as exc:  # noqa: BLE001
        pytest.skip(f"Test database not reachable: {str(exc).splitlines()[0][:120]}")
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    maker = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with maker() as db:
        sync_catalog(db)
    yield maker
    engine.dispose()


@pytest.fixture()
def client(test_sessionmaker):
    def override():
        db = test_sessionmaker()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override
    yield TestClient(app)  # not a context manager: skips the startup hook that targets the real DB
    app.dependency_overrides.clear()
