"""Optional operator-funded usage units. A provider failure releases the customer's hold."""
import os

from fastapi import HTTPException
from sqlalchemy import text


def units_per_request():
    raw = os.getenv("AI_CREDITS_PER_REQUEST")
    if not raw:
        return None
    try:
        units = int(raw)
        if 1 <= units <= 1000000:
            return units
    except ValueError:
        pass
    raise HTTPException(503, "Invalid credit configuration.")


def balance(conn, owner):
    return conn.execute(text("SELECT coalesce(sum(units),0) FROM usage_credits "
                             "WHERE owner=:owner AND state<>'released'"), {"owner": owner}).scalar_one()


def reserve(conn, owner, run_id):
    units = units_per_request()
    if units is None:
        return
    # Caller holds the existing shared AI quota lock until reservation commits.
    if balance(conn, owner) < units:
        raise HTTPException(429, "Insufficient usage credits.")
    conn.execute(text("INSERT INTO usage_credits(id,owner,units,state) VALUES(:id,:owner,:units,'reserved')"),
                 {"id": run_id, "owner": owner, "units": -units})


def settle(conn, run_id, success):
    conn.execute(text("UPDATE usage_credits SET state=:state WHERE id=:id AND state='reserved'"),
                 {"state": "spent" if success else "released", "id": run_id})


def release_abandoned(conn):
    # HTTP calls expire within seconds. Leave a full day for reconciliation before releasing a lost hold.
    conn.execute(text("""
        UPDATE usage_credits c SET state='released'
        WHERE c.state='reserved' AND c.created_at < now()-interval '24 hours'
        AND NOT EXISTS (SELECT 1 FROM project_jobs j WHERE j.id=c.id AND j.status='running' AND j.expires_at>now())
    """))
