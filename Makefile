.PHONY: dev test seed lint eval docker-up docker-down

# Default target
all: test

# Start both API and Web in development mode
dev-api:
	cd services/api && python -m uvicorn app.main:app --reload --port 8000

dev-web:
	cd apps/web && npm run dev

# Run comprehensive automated test suite (Audit tamper proof, AI invariants, NER)
test:
	python -m pytest services/api/tests -v

# Seed database with 12 users (3 per role), 14 disputes across 5 categories and tiers, and complete SHA-256 audit chains
seed:
	python services/api/app/seed.py

# Run AI evaluation & 200 synthetic dispute simulation
eval:
	python services/ai/evaluate.py

# Linting
lint:
	cd apps/web && npm run lint

# Docker Compose orchestration
docker-up:
	docker compose up --build -d

docker-down:
	docker compose down
