<div align="center">

# 🗂️ DataPilot

### AI Document Processing Pipeline

[![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?style=for-the-badge&logo=nestjs)](https://nestjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://typescriptlang.org)
[![OpenAI](https://img.shields.io/badge/GPT--4o-Extraction-412991?style=for-the-badge&logo=openai)](https://openai.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql)](https://postgresql.org)
[![BullMQ](https://img.shields.io/badge/BullMQ-Queue-FF6B6B?style=for-the-badge)](https://bullmq.io)
[![MinIO](https://img.shields.io/badge/MinIO-S3--Storage-C72E49?style=for-the-badge&logo=minio)](https://min.io)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)](https://docker.com)
[![CI](https://github.com/rabari1102/datapilot/actions/workflows/ci.yml/badge.svg)](https://github.com/rabari1102/datapilot/actions)

> An intelligent document ingestion and extraction platform. Upload PDFs, invoices, contracts, and images — DataPilot extracts structured data using OCR + GPT-4o function calling, validates it against configurable JSON schemas, scores confidence per field, and delivers results via webhooks.

</div>

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DataPilot Platform                           │
│                                                                     │
│  Client ──── POST /api/documents/upload ───────────────────────┐  │
│                                                                  ↓  │
│                                             ┌──────────────────────┐│
│                                             │   Document Upload    ││
│                                             │  • Validate mimetype ││
│                                             │  • Store to S3/MinIO ││
│                                             │  • Create DB record  ││
│                                             └──────────┬───────────┘│
│                                                        │ BullMQ job  │
│                          ┌─────────────────────────────▼──────────┐ │
│                          │       Extraction Pipeline Worker        │ │
│                          │                                         │ │
│                          │  Step 1: OCR (Tesseract.js)             │ │
│                          │    → Extract raw text from PDF/image    │ │
│                          │                                         │ │
│                          │  Step 2: GPT-4o (Function Calling)      │ │
│                          │    → Extract structured JSON fields     │ │
│                          │                                         │ │
│                          │  Step 3: Schema Validation (Zod)        │ │
│                          │    → Validate against extraction schema │ │
│                          │                                         │ │
│                          │  Step 4: Confidence Scoring             │ │
│                          │    → Per-field confidence (0.0–1.0)     │ │
│                          │                                         │ │
│                          │  Step 5: Webhook Delivery               │ │
│                          │    → POST results to configured URL     │ │
│                          └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## ✨ Features

### 📄 Document Ingestion
- **File upload** — PDF, PNG, JPG, TIFF via multipart form
- **S3-compatible storage** — MinIO (local) or AWS S3
- **MIME type validation** and file size limits
- **Project-based organization** — group documents by project

### 🔍 AI Extraction Pipeline
- **OCR** via Tesseract.js (self-hosted, no API cost)
- **GPT-4o function calling** — returns strictly typed JSON
- **Configurable extraction schemas** — define expected fields per document type
- **Template library** — built-in templates for invoices, contracts, receipts

### ✅ Validation & Confidence
- **Zod schema validation** of extracted fields
- **Per-field confidence score** (0.0–1.0) based on OCR quality + LLM certainty
- **Manual review queue** — documents with confidence < 0.85 flagged for review
- **Extraction audit trail** — full input/output logged per pipeline step

### 🔔 Webhook Delivery
- **HMAC-SHA256 signed** webhook payloads
- **BullMQ retry** — 3 attempts with exponential backoff
- **Delivery history** — status, response code, attempts logged
- **Batch results** — CSV export of extracted fields

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Runtime | Node.js 20 LTS | All services |
| Framework | NestJS 10 + TypeScript 5 | API and pipeline |
| AI | OpenAI GPT-4o (function calling) | Structured extraction |
| OCR | Tesseract.js | Text extraction from images/PDFs |
| Storage | MinIO (S3-compatible) | Document file storage |
| Database | PostgreSQL 16 + TypeORM | Metadata and results |
| Queue | BullMQ + Redis | Async pipeline jobs |
| Validation | Zod | Schema-based field validation |
| Docs | Swagger / OpenAPI 3.0 | API reference |
| CI/CD | GitHub Actions | Lint, test, build |
| Container | Docker + Docker Compose | Local dev stack |

---

## 📁 Project Structure

```
datapilot/
├── src/
│   ├── modules/
│   │   ├── documents/          # File upload, storage, CRUD
│   │   │   ├── upload/         # Multer + S3 upload handler
│   │   │   ├── entities/       # Document TypeORM entity
│   │   │   └── dto/            # Upload DTOs
│   │   ├── extraction/         # OCR → GPT-4o → validate pipeline
│   │   │   ├── ocr/            # Tesseract.js OCR service
│   │   │   ├── llm/            # GPT-4o function calling service
│   │   │   ├── validation/     # Zod schema validator
│   │   │   └── entities/       # ExtractionJob, ExtractedField entities
│   │   ├── schemas/            # Extraction schema CRUD
│   │   ├── webhooks/           # Webhook delivery + BullMQ processor
│   │   ├── projects/           # Project management
│   │   └── auth/               # JWT authentication
│   ├── workers/
│   │   └── extraction.worker.ts  # BullMQ pipeline orchestrator
│   ├── queues/
│   │   └── queue.constants.ts
│   ├── storage/
│   │   └── s3.service.ts       # MinIO/S3 abstraction
│   └── main.ts
├── tests/
│   ├── unit/                   # Service unit tests
│   ├── integration/            # Pipeline integration tests
│   └── e2e/                    # API end-to-end tests
├── infra/
│   └── docker/
│       ├── docker-compose.yml
│       └── Dockerfile
├── docs/
│   └── EXTRACTION_SCHEMAS.md
├── scripts/
│   └── seed.ts
└── .github/workflows/ci.yml
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+, Docker & Docker Compose, OpenAI API Key

### 1. Clone & Install
```bash
git clone https://github.com/rabari1102/datapilot.git
cd datapilot
npm install
```

### 2. Configure
```bash
cp .env.example .env
# Add OPENAI_API_KEY and other credentials
```

### 3. Start Infrastructure
```bash
docker compose -f infra/docker/docker-compose.yml up -d
```

### 4. Run API
```bash
npm run start:dev
# API: http://localhost:3000/api
# Swagger: http://localhost:3000/api/docs
# MinIO Console: http://localhost:9001
```

### 5. Upload a Document
```bash
curl -X POST http://localhost:3000/api/documents/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@invoice.pdf" \
  -F "projectId=proj-001" \
  -F "schemaId=schema-invoice"
```

---

## 📡 API Reference

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/documents/upload` | Upload document for processing |
| GET | `/api/documents` | List documents with status |
| GET | `/api/documents/:id` | Document details + extracted fields |
| GET | `/api/documents/:id/fields` | Extracted fields with confidence |
| POST | `/api/schemas` | Create extraction schema |
| GET | `/api/schemas` | List schemas |
| POST | `/api/webhooks` | Configure webhook endpoint |
| GET | `/api/webhooks/:id/deliveries` | Webhook delivery history |

---

## 🔄 Extraction Pipeline

```
1. Upload:      PDF/image → S3 storage → DB record (status: pending)
2. Queue:       BullMQ job created → status: processing
3. OCR:         Tesseract.js extracts raw text → stored in job record
4. LLM Extract: GPT-4o function calling with schema-guided extraction
                → Returns structured JSON with per-field confidence
5. Validate:    Zod validates extracted fields against schema rules
6. Score:       Confidence averaged across OCR quality + LLM certainty
7. Store:       ExtractedField records saved per field (value + confidence)
8. Flag:        avg_confidence < 0.85 → marked for manual review
9. Webhook:     Results POSTed to configured URL (HMAC-signed)
10. Complete:   status: completed | needs_review | failed
```

---

## 📋 Extraction Schema Example

```json
{
  "name": "Invoice Schema",
  "documentType": "invoice",
  "fields": [
    { "name": "invoice_number", "type": "string",  "required": true  },
    { "name": "vendor_name",    "type": "string",  "required": true  },
    { "name": "total_amount",   "type": "number",  "required": true  },
    { "name": "invoice_date",   "type": "date",    "required": true  },
    { "name": "due_date",       "type": "date",    "required": false },
    { "name": "line_items",     "type": "array",   "required": false }
  ]
}
```

---

## 🗃️ Database Schema

```sql
projects(id, name, webhook_url, webhook_secret, api_key_hash)
documents(id, project_id, filename, s3_key, mime_type, status, created_at)
extraction_schemas(id, project_id, name, document_type, fields JSONB)
extraction_jobs(id, document_id, schema_id, status, ocr_text, started_at, completed_at)
extracted_fields(id, job_id, field_name, value TEXT, confidence FLOAT, source_text TEXT)
webhook_deliveries(id, document_id, url, status, http_status, attempts, delivered_at)
```

---

## 🗺️ Roadmap

- [x] PDF/image upload with S3 storage
- [x] Tesseract.js OCR text extraction
- [x] GPT-4o function calling structured extraction
- [x] Zod schema validation with per-field confidence
- [x] BullMQ async processing pipeline
- [x] HMAC-signed webhook delivery
- [x] Manual review flagging (confidence < 0.85)
- [x] Docker Compose local dev stack
- [x] GitHub Actions CI
- [ ] Batch upload (ZIP of 500 documents)
- [ ] CSV export of extracted data
- [ ] Fine-tuned extraction for specific industries
- [ ] Human-in-the-loop review dashboard

---

## 👨‍💻 Author

**Pragnesh Kalotara** — Team Lead & Senior Backend Developer

[![Portfolio](https://img.shields.io/badge/Portfolio-thepragnesh.in-7c3aed?style=flat-square)](https://thepragnesh.in)
[![GitHub](https://img.shields.io/badge/GitHub-rabari1102-181717?style=flat-square&logo=github)](https://github.com/rabari1102)

---

<div align="center">
<sub>⭐ Star this repo if it helped you understand AI document processing pipelines</sub>
</div>
