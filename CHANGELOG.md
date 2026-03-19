# Changelog

## [1.0.0] — 2025-03-19

### Added

#### Core Pipeline
- 5-step async extraction pipeline via BullMQ:
  S3 Download → OCR → GPT-4o Extraction → Zod Validation → Webhook Delivery
- Pipeline status tracking: pending → ocr → llm → validating → completed/failed
- Per-job token usage tracking for cost monitoring
- Full audit trail: every pipeline step logged in extraction_jobs table

#### Document Ingestion
- Multipart file upload: PDF, PNG, JPEG, TIFF (50MB limit)
- S3/MinIO storage with uuid-prefixed keys
- Immediate response (async processing via BullMQ)

#### OCR
- Tesseract.js self-hosted OCR (no per-page API cost)
- Confidence normalization: 0-100 → 0.0-1.0
- PDF support placeholder (pdf2pic integration ready)

#### GPT-4o Extraction
- OpenAI function calling for strictly typed JSON output
- Dynamic function spec generated from ExtractionSchema fields
- Per-field confidence scores from LLM response
- temperature: 0.1 for deterministic, reproducible results

#### Validation & Confidence
- Zod schema validation per extracted field
- avgConfidence computed from valid fields only
- documents with avgConfidence < 0.85 → status: needs_review

#### Webhook Delivery
- HMAC-SHA256 signed payloads (X-DataPilot-Signature header)
- BullMQ retry: 3 attempts, exponential backoff (5s/25s/125s)
- Full delivery history in webhook_deliveries table

#### Infrastructure
- Docker Compose: PostgreSQL, Redis, MinIO, Bull Board, API
- MinIO console at http://localhost:9001
- GitHub Actions CI: lint, test, build, Docker
