# Pinned on 2026-12-10; refresh deliberately with a dependency/image audit.
FROM python@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016
WORKDIR /app
COPY backend/local-provider/app.py /app/app.py
COPY backend/local-provider/data /app/fixtures
COPY backend/local-provider/requirements.txt /app/requirements.txt
COPY scripts/import-google-snapshot.py /app/import-google-snapshot.py
COPY backend/admin/db/10-notifications.sql /app/10-notifications.sql
COPY backend/admin/db/11-data-quality-owner.sql /app/11-data-quality-owner.sql
COPY backend/admin/db/12-offer-dispatch.sql /app/12-offer-dispatch.sql
COPY backend/admin/db/13-local-schema-compat.sql /app/13-local-schema-compat.sql
COPY backend/admin/db/14-template-editor.sql /app/14-template-editor.sql
COPY backend/admin/db/16-contract-template-drive.sql /app/16-contract-template-drive.sql
COPY backend/admin/db/15-department-chat.sql /app/15-department-chat.sql
RUN pip install --no-cache-dir -r /app/requirements.txt
EXPOSE 8090
CMD ["python", "/app/app.py"]
