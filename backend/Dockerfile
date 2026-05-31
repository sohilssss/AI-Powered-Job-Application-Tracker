# Use a lightweight python base image
FROM python:3.11-slim

# Set work directory
WORKDIR /code

# Install system dependencies for compiling psycopg2 and sqlite if needed
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY ./app ./app

# Create database file placeholder
RUN touch /code/jobs.db && chmod 777 /code/jobs.db

# Hugging Face Spaces defaults to port 7860
EXPOSE 7860

# CMD to launch FastAPI via uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
