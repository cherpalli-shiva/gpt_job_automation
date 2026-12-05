FROM python:3.12-slim@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /service
COPY requirements.txt .
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export PIP_CERT=/run/secrets/build_ca; fi && \
    python -m pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --no-create-home app
COPY *.py alembic.ini ./
COPY migrations ./migrations
COPY reference ./reference
RUN chmod -R a=rX /service
USER 10001
EXPOSE 8010
CMD ["sh", "-c", "exec python -m uvicorn main:app --host 0.0.0.0 --port ${PORT:-8010} --no-access-log --no-server-header"]
