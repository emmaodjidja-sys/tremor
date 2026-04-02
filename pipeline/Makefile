.PHONY: setup ingest ingest-full analyse test clean

setup:
	python -m venv .venv
	.venv/bin/pip install -r requirements.txt

ingest:
	python -m src.ingest.acled_client --mode incremental --days 60

ingest-full:
	python -m src.ingest.acled_client --mode full

analyse:
	python pipeline.py

test:
	python -m pytest tests/ -v --tb=short

clean:
	find . -type d -name __pycache__ -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
