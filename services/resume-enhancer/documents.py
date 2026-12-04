"""Parse bounded, text-readable uploads and export plain resume text."""

import re
from io import BytesIO
from zipfile import BadZipFile, ZipFile

from docx import Document
from docx.opc.exceptions import PackageNotFoundError
from lxml.etree import XMLSyntaxError
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
from xml.sax.saxutils import escape

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_TEXT_LENGTH = 30_000
SECTION_LABELS = {
    "summary", "professional summary", "profile", "experience", "work experience",
    "professional experience", "employment history", "professional background", "career experience",
    "academic background", "academic qualifications", "volunteer experience", "volunteering",
    "selected projects", "research", "career summary", "employment", "education", "skills", "technical skills", "projects",
    "certifications", "languages", "links", "awards", "publications",
}


class DocumentError(ValueError):
    pass


def table_lines(table):
    """Keep populated cells in reading order and include merged cells once."""
    seen = set()
    for row in table.rows:
        cells = []
        for cell in row.cells:
            if cell._tc in seen:
                continue
            seen.add(cell._tc)
            if value := cell.text.strip():
                cells.append(value)
        if cells:
            yield " | ".join(cells)


def parse_document(data: bytes) -> tuple[str, str]:
    if not data or len(data) > MAX_UPLOAD_BYTES:
        raise DocumentError("Upload a PDF or DOCX of up to 5 MiB.")
    stream = BytesIO(data)
    try:
        if data.startswith(b"%PDF-"):
            media_type = "application/pdf"
            reader = PdfReader(stream)
            if reader.is_encrypted:
                raise DocumentError("Remove the password before uploading.")
            if len(reader.pages) > 20:
                raise DocumentError("Upload a PDF with no more than 20 pages.")
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
        elif data.startswith(b"PK\x03\x04"):
            media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            with ZipFile(stream) as archive:
                entries = archive.infolist()
                if len(entries) > 1024 or sum(item.file_size for item in entries) > 25 * 1024 * 1024:
                    raise DocumentError("The DOCX expands beyond the supported limits.")
                if {"word/document.xml", "[Content_Types].xml"} - set(archive.namelist()):
                    raise DocumentError("The archive is not a DOCX document.")
            stream.seek(0)
            document = Document(stream)
            blocks = []
            for item in document.iter_inner_content():
                if hasattr(item, "text"):
                    blocks.append(item.text)
                else:
                    blocks.extend(table_lines(item))
            headers, footers = [], []
            for section in document.sections:
                for part, collected in ((section.header, headers), (section.footer, footers)):
                    for paragraph in part.paragraphs:
                        value = paragraph.text.strip()
                        if value and value not in collected:
                            collected.append(value)
            text = "\n".join([*headers, *blocks, *footers])
        else:
            raise DocumentError("Only PDF and DOCX file signatures are supported.")
    except (BadZipFile, PdfReadError, PackageNotFoundError, XMLSyntaxError, KeyError) as error:
        raise DocumentError("The document is corrupt or uses an unsupported format.") from error

    text = text.strip()
    if not text:
        raise DocumentError("No readable text found. Upload a text-readable version of this document.")
    if len(text) > MAX_TEXT_LENGTH:
        raise DocumentError("The document exceeds 30,000 characters of extracted text.")
    return media_type, text


def extract_sections(text: str) -> list[dict[str, str]]:
    name = "Header"
    lines = []
    sections = []
    for line in text.splitlines():
        heading = re.sub(r"\s+", " ", line.strip().rstrip(":")).casefold()
        if heading in SECTION_LABELS:
            if lines:
                sections.append({"heading": name, "text": "\n".join(lines).strip()})
            name, lines = line.strip().rstrip(":"), []
        else:
            lines.append(line)
    if lines:
        sections.append({"heading": name, "text": "\n".join(lines).strip()})
    return [section for section in sections if section["text"]]


def export_document(sections: list[dict[str, str]], file_format: str) -> bytes:
    buffer = BytesIO()
    if file_format == "docx":
        document = Document()
        for section in sections:
            document.add_heading(section["heading"], level=1)
            for line in section["text"].splitlines():
                document.add_paragraph(line)
        document.save(buffer)
    else:
        styles = getSampleStyleSheet()
        blocks = []
        for section in sections:
            blocks.append(Paragraph(escape(section["heading"]), styles["Heading2"]))
            for line in section["text"].splitlines():
                if line.strip():
                    blocks.append(Paragraph(escape(line), styles["BodyText"]))
            blocks.append(Spacer(1, 8))
        SimpleDocTemplate(buffer, title="Resume").build(blocks)
    return buffer.getvalue()
