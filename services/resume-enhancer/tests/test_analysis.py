from analysis import analyze_sections


def test_scoring_and_evidence():
    result = analyze_sections([{"heading": "Skills", "text": "Snowflake and SQL Server"}], [
        {"phrase": "Snowflake", "priority": "required"},
        {"phrase": "PostgreSQL", "priority": "required"},
        {"phrase": "Kubernetes", "priority": "required"},
    ])
    assert result["required_alignment"] == 50
    assert result["preferred_alignment"] is None
    assert [item["status"] for item in result["matches"]] == ["exact", "transferable", "unsupported"]
    assert result["matches"][1]["evidence"]["text"] == "Snowflake and SQL Server"
    assert result["matches"][2]["evidence"] is None
