# Pinned on 2026-12-15; OS packages are upgraded during the image build and
# the base digest is refreshed deliberately with a dependency/image audit.
FROM python@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016
WORKDIR /app
COPY backend/local-provider/app.py /app/app.py
COPY backend/local-provider/volume-init.py /app/volume-init.py
COPY backend/local-provider/data /app/fixtures
COPY backend/local-provider/requirements.txt /app/requirements.txt
COPY scripts/import-google-snapshot.py /app/import-google-snapshot.py
COPY backend/admin/db/06-workflow-runs.sql /app/06-workflow-runs.sql
COPY backend/admin/db/10-notifications.sql /app/10-notifications.sql
COPY backend/admin/db/11-data-quality-owner.sql /app/11-data-quality-owner.sql
COPY backend/admin/db/12-offer-dispatch.sql /app/12-offer-dispatch.sql
COPY backend/admin/db/13-local-schema-compat.sql /app/13-local-schema-compat.sql
COPY backend/admin/db/14-template-editor.sql /app/14-template-editor.sql
COPY backend/admin/db/16-contract-template-drive.sql /app/16-contract-template-drive.sql
COPY backend/admin/db/15-department-chat.sql /app/15-department-chat.sql
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && python -m pip install --no-cache-dir --upgrade 'pip>=26.1.2' \
    && pip install --no-cache-dir -r /app/requirements.txt \
    && groupadd --system app \
    && useradd --system --gid app --home-dir /app --no-create-home app \
    && mkdir -p /app/data \
    && chown -R app:app /app
EXPOSE 8090
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8090/health', timeout=2)"]
USER app
CMD ["python", "/app/app.py"]
