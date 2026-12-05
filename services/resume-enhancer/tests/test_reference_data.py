from datetime import date
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from career_import import profile_proposal
from career_profile import experience_months
from career_profile_models import Address, Education, Employment, Personal
from main import app
from test_resume_api import auth, pytestmark

REF = "/api/v1/reference-data/"


def test_directory_and_location_searches_use_real_records(auth):
    headers = auth(str(uuid4()))
    with TestClient(app) as client:
        def search(kind, **params):
            return client.get(REF + kind, headers=headers, params=params).json()["items"]

        assert client.get(REF + "countries").status_code == 401
        assert len(search("regions", country="US", limit=50)) == 50
        assert len(search("regions", country="IN", limit=50)) == 36
        assert "District of Columbia" in [row["label"] for row in search("regions", country="US", q="DC")]
        assert search("dialing-code", q="India")[0]["phone"] == "+91"
        assert any(row["label"] == "Mumbai" for row in search("cities", country="IN", region="IN.16", q="Mumbai"))
        assert any(row["label"] == "Cambridge" for row in search("cities", country="US", region="US.MA", q="Cambridge"))
        assert search("cities", country="IN", region="US.MA", q="Cambridge") == []

        mit = search("institutions", q="MIT", country="US", region="US.MA")[0]
        assert mit["id"] == "ipeds:166683"
        assert mit["city"] == "Cambridge" and mit["postal_code"] == "02139-4301" and mit["street"]
        assert "Pima Community College" in [row["label"] for row in search("institutions", country="US", q="Pima Community College")]
        assert search("institutions", q="Atlanta Technical College", country="US", region="US.GA")[0]["id"] == "ipeds:138840"
        assert any(row["id"] == "ror:02qyf5152" and row["source"] == "ROR" for row in
                   search("institutions", country="IN", region="IN.16", q="IIT Bombay"))
        assert search("institutions", country="IN", q="MIT Cambridge Massachusetts") == []
        assert any("Computer Science" in row["label"] for row in search("field-of-study", q="Computer Science"))
        first = client.get(REF + "institutions", headers=headers, params={"country": "US", "limit": 3}).json()
        later = search("institutions", country="US", offset=first["next_offset"], limit=3)
        assert first["total"] == 5934 and not ({row["id"] for row in first["items"]} & {row["id"] for row in later})


def test_structured_addresses_dates_and_manual_education():
    Address(country_code="US", region_code="US.CA", postal_code="90210-1234")
    Address(country_code="IN", region_code="IN.16", postal_code="400 001")
    Address(country_code="GB", postal_code="SW1A 1AA")
    Address(country="Other", postal_code="Q9X 26V")
    with pytest.raises(ValidationError):
        Address(country_code="IN", postal_code="90210")
    with pytest.raises(ValidationError):
        Address(country_code="US", region_code="IN.16")
    with pytest.raises(ValidationError):
        Education(start="2024", end="2023-12")
    with pytest.raises(ValidationError):
        Personal(birth_date=date(2099, 12, 31))
    assert Education(institution="Fictional manual academy", start="2024", expected_graduation="2028").institution_id is None
    assert experience_months([Employment(start="2020", end="2022"), Employment(start="2020-01", end="2020-06")]) == 6

    imported, _ = profile_proposal([
        {"heading": "Experience", "text": "Employer: Fictional Labs\nJob title: Developer\n2019 - 2024"},
        {"heading": "Education", "text": "Institution: Fictional academy\nDegree: BSc\nExpected graduation: 2027"},
        {"heading": "Certifications", "text": "Certification: Example\nIssued: 2020-02-29"},
    ], "mixed-precision-fixture")
    assert (imported.employment[0].start, imported.employment[0].end) == ("2019", "2024")
    assert imported.education[0].expected_graduation == "2027"
    assert imported.certifications[0].issued == "2020-02-29"
