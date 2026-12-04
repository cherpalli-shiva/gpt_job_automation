from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from main import app
from test_resume_api import auth


def test_quota_price_snapshot_per_subject_and_unknown_charges(auth, monkeypatch):
    from fastapi import HTTPException
    from enhancement import reserve_usage
    from storage import database
    from sqlalchemy import text

    owner = str(uuid4())
    run = uuid4()
    monkeypatch.setenv("AI_USER_DAILY_LIMIT","1")
    monkeypatch.setenv("AI_INPUT_USD_PER_MILLION","2")
    monkeypatch.setenv("AI_OUTPUT_USD_PER_MILLION","4")
    with database().begin() as conn:
        reserve_usage(conn,run,None,owner,"synthetic-model")
    client = TestClient(app)
    url = "/api/v1/usage"
    assert client.get(url,headers=auth(owner)).json()["estimated_usd"] is None
    with pytest.raises(HTTPException) as limited:
        with database().begin() as conn:
            reserve_usage(conn,uuid4(),None,owner,"synthetic-model")
    assert limited.value.status_code == 429
    monkeypatch.setenv("AI_INPUT_USD_PER_MILLION","99")
    with database().begin() as conn:
        conn.execute(text("UPDATE ai_runs SET input_tokens=100, output_tokens=25, status='succeeded' WHERE id=:id"),
                     {"id":run})
    data = client.get(url,headers=auth(owner)).json()
    assert data["estimated_usd"] == pytest.approx(.0003)
    assert data["requests"] == 1 and data["unpriced_requests"] == 0
    assert client.get(url,headers=auth(str(uuid4()))).json()["requests"] == 0


def test_optional_credit_reservations_are_owner_scoped_and_settle_once(auth, monkeypatch):
    import credits
    from fastapi import HTTPException
    from sqlalchemy import text
    from storage import database
    from enhancement import reserve_usage
    owner = str(uuid4())
    monkeypatch.setenv("AI_CREDITS_PER_REQUEST","2")
    run_id = uuid4()
    with database().begin() as conn:
        conn.execute(text("INSERT INTO usage_credits(id,owner,units,state) VALUES(:id,:owner,2,'granted')"),
                     {"id":uuid4(),"owner":owner})
        reserve_usage(conn,run_id,None,owner,"fixture")
    client = TestClient(app)
    assert client.get("/api/v1/usage",headers=auth(owner)).json()["credit_balance"] == 0
    with pytest.raises(HTTPException) as denied:
        with database().begin() as conn:
            reserve_usage(conn,uuid4(),None,owner,"fixture")
    assert denied.value.status_code == 429
    with database().begin() as conn:
        credits.settle(conn,run_id,False)
        credits.settle(conn,run_id,False)
        assert credits.balance(conn,owner) == 2
        next_run = uuid4()
        reserve_usage(conn,next_run,None,owner,"fixture")
        credits.settle(conn,next_run,True)
        credits.settle(conn,next_run,False)
        assert credits.balance(conn,owner) == 0
    assert client.get("/api/v1/usage",headers=auth(str(uuid4()))).json()["credit_balance"] == 0


def test_worker_releases_expired_credit_hold():
    import credits
    from sqlalchemy import text
    from storage import database
    identifier = uuid4()
    with database().begin() as conn:
        conn.execute(text("INSERT INTO usage_credits(id,owner,units,state,created_at) "
                          "VALUES(:id,:owner,-2,'reserved',now()-interval '25 hours')"),
                     {"id":identifier,"owner":str(uuid4())})
        credits.release_abandoned(conn)
        assert conn.execute(text("SELECT state FROM usage_credits WHERE id=:id"),{"id":identifier}).scalar_one() == "released"


def test_monetary_caps_hold_estimated_spend_and_require_rates(monkeypatch):
    from concurrent.futures import ThreadPoolExecutor
    from decimal import Decimal

    from fastapi import HTTPException

    from ai_transport import projected_cost
    from enhancement import reserve_usage
    from storage import database

    owner = str(uuid4())
    monkeypatch.setenv("AI_USER_DAILY_USD_LIMIT", str(projected_cost(Decimal("2"), Decimal("4"))))
    monkeypatch.setenv("AI_USER_DAILY_LIMIT", "10")
    monkeypatch.setenv("AI_PLATFORM_DAILY_LIMIT", "100000")
    monkeypatch.setenv("AI_INPUT_USD_PER_MILLION", "2")
    monkeypatch.delenv("AI_OUTPUT_USD_PER_MILLION", raising=False)

    def reserve(subject):
        try:
            with database().begin() as conn:
                reserve_usage(conn, uuid4(), None, subject, "fixture")
        except HTTPException as error:
            return error.status_code
        return 200

    assert reserve(owner) == 503
    monkeypatch.setenv("AI_OUTPUT_USD_PER_MILLION", "4")
    with ThreadPoolExecutor(max_workers=2) as executor:
        assert sorted(executor.map(reserve, (owner, owner))) == [200, 429]
    assert reserve(str(uuid4())) == 200
    # Price edits cannot lower the reservations for the existing rows.
    monkeypatch.setenv("AI_INPUT_USD_PER_MILLION", "1")
    assert reserve(owner) == 429
    monkeypatch.setenv("AI_PLATFORM_DAILY_USD_LIMIT", "0")
    assert reserve(str(uuid4())) == 429
