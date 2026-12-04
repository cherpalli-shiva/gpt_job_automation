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
