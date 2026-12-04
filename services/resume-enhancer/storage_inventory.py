"""Stream an owner-free copy manifest. Run only as a trusted migration operator."""
import argparse
import hashlib
import json
import os
import re
from urllib.parse import urlsplit

import httpx

from sqlalchemy import text
from storage import database


def inventory(batch_size=10):
    cursor = None
    while True:
        with database().connect() as conn:
            rows = conn.execute(text("""
                SELECT id, original, original_type FROM resumes
                WHERE CAST(:cursor AS uuid) IS NULL OR id > CAST(:cursor AS uuid)
                ORDER BY id LIMIT :limit
            """), {"cursor": cursor, "limit": batch_size}).mappings().all()
        if not rows:
            return
        for row in rows:
            cursor = row["id"]
            data = row["original"]
            yield {"key": f"originals/{cursor}", "content_type": row["original_type"],
                   "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def verify_copy(client, bucket, records):
    # Supabase buckets can have display names distinct from their ids. Require the configured id.
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", bucket):
        raise ValueError("Use a valid private bucket id.")
    details = client.get("bucket/" + bucket)
    details.raise_for_status()
    if details.json().get("public") is not False:
        raise ValueError("The destination bucket must be private.")
    count = 0
    for record in records:
        digest = hashlib.sha256()
        length = 0
        with client.stream("GET", f"object/authenticated/{bucket}/{record['key']}") as response:
            response.raise_for_status()
            for chunk in response.iter_bytes(65536):
                length += len(chunk)
                if length > record["size"]:
                    raise ValueError("Size mismatch: " + record["key"])
                digest.update(chunk)
        if length != record["size"] or digest.hexdigest() != record["sha256"]:
            raise ValueError("Verification failed: " + record["key"])
        count += 1
    return count


def storage_client():
    # Use the configured Supabase identity origin; do not take a credential recipient from a manifest.
    url = urlsplit(os.environ["AUTH_ISSUER"])
    if url.scheme != "https" or not url.hostname or url.username or url.password or url.path.rstrip("/") != "/auth/v1":
        raise ValueError("Configure the trusted HTTPS Supabase Auth issuer.")
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return httpx.Client(base_url=f"https://{url.netloc}/storage/v1/", follow_redirects=False, timeout=15,
                        headers={"apikey": key, "Authorization": "Bearer " + key})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--batch-size", type=int, choices=range(1, 21), default=5)
    parser.add_argument("--verify-private-bucket", help="Read staged objects back and compare with database bytes.")
    args = parser.parse_args()
    records = inventory(args.batch_size)
    if args.verify_private_bucket:
        with storage_client() as client:
            print(json.dumps({"verified": verify_copy(client, args.verify_private_bucket, records)}))
    else:
        for item in records:
            print(json.dumps(item))
