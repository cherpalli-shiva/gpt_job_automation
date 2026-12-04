from io import BytesIO

import pytest
from docx import Document
from pypdf import PdfReader

from documents import DocumentError, export_document, extract_sections, parse_document


SECTIONS = [
    {"heading": "Experience", "text": "Maintained SQL reports.\nImproved accessibility."},
    {"heading": "Education", "text": "First degree\nSecond degree"},
]


@pytest.mark.parametrize("kind", ["docx", "pdf"])
def test_export_opens_and_keeps_all_records(kind):
    raw = export_document(SECTIONS, kind)
    media_type, parsed = parse_document(raw)
    assert media_type
    assert "Improved accessibility." in parsed
    assert "First degree" in parsed and "Second degree" in parsed
    assert [section["heading"] for section in extract_sections(parsed)] == ["Experience", "Education"]
    if kind == "pdf":
        assert len(PdfReader(BytesIO(raw)).pages) == 1
    else:
        assert Document(BytesIO(raw)).paragraphs[0].text == "Experience"


def test_rejects_non_document():
    with pytest.raises(DocumentError, match="signatures"):
        parse_document(b"filename extensions are not a signature")


def test_rejects_encrypted_pdf():
    from pypdf import PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    writer.encrypt("fixture-password")
    buffer = BytesIO()
    writer.write(buffer)
    with pytest.raises(DocumentError, match="password"):
        parse_document(buffer.getvalue())


def test_docx_table_keeps_merged_and_sparse_section_rows():
    document = Document()
    table = document.add_table(rows=3, cols=2)
    table.cell(0, 0).merge(table.cell(0, 1)).text = "Employment History"
    table.cell(1, 0).text = "Employer: Sample Cooperative"
    table.cell(2, 0).text = "Built SQL reports."
    table.cell(2, 1).text = "Reviewed 8 dashboards."
    body = BytesIO()
    document.save(body)
    _, text = parse_document(body.getvalue())
    assert extract_sections(text) == [{
        "heading": "Employment History",
        "text": "Employer: Sample Cooperative\nBuilt SQL reports. | Reviewed 8 dashboards.",
    }]
