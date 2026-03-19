# Extraction Schema Reference

## Built-in Templates

### Invoice Schema
```json
{
  "name": "Invoice",
  "documentType": "invoice",
  "fields": [
    { "name": "invoice_number", "type": "string", "required": true },
    { "name": "vendor_name",    "type": "string", "required": true },
    { "name": "total_amount",   "type": "number", "required": true },
    { "name": "invoice_date",   "type": "date",   "required": true },
    { "name": "due_date",       "type": "date",   "required": false },
    { "name": "tax_amount",     "type": "number", "required": false }
  ]
}
```

### Contract Schema
```json
{
  "name": "Contract",
  "documentType": "contract",
  "fields": [
    { "name": "parties",         "type": "array",  "required": true },
    { "name": "effective_date",  "type": "date",   "required": true },
    { "name": "expiry_date",     "type": "date",   "required": false },
    { "name": "contract_value",  "type": "number", "required": false },
    { "name": "jurisdiction",    "type": "string", "required": false }
  ]
}
```

## Confidence Scoring
- **>= 0.85** → `status: completed` (high confidence, no review needed)
- **< 0.85**  → `status: needs_review` (flagged for manual review)
- Per-field confidence returned from GPT-4o function call
- Final avg = mean confidence of all **valid** fields only

## Webhook Payload
```json
{
  "event": "document.processed",
  "documentId": "uuid",
  "filename": "invoice.pdf",
  "status": "completed",
  "avgConfidence": 0.92,
  "processedAt": "2024-03-19T12:00:00Z",
  "fields": [
    { "name": "invoice_number", "value": "INV-2024-001", "confidence": 0.97, "isValid": true },
    { "name": "total_amount",   "value": "1500.50",       "confidence": 0.94, "isValid": true }
  ]
}
```
