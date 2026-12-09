FROM python:3.12-slim
WORKDIR /app
COPY app.py /app/app.py
COPY data /app/fixtures
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt
EXPOSE 8090
CMD ["python", "/app/app.py"]
