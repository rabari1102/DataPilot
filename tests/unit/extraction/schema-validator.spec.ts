import { SchemaValidatorService } from '../../../src/modules/extraction/validation/schema-validator.service';
import { SchemaField } from '../../../src/modules/schemas/entities/extraction-schema.entity';

describe('SchemaValidatorService', () => {
  let service: SchemaValidatorService;

  const SCHEMA: SchemaField[] = [
    { name: 'invoice_number', type: 'string', required: true },
    { name: 'total_amount',   type: 'number', required: true },
    { name: 'vendor_name',    type: 'string', required: true },
    { name: 'notes',          type: 'string', required: false },
  ];

  beforeEach(() => { service = new SchemaValidatorService(); });

  it('should validate correctly extracted fields', () => {
    const extracted = {
      invoice_number: { value: 'INV-2024-001', confidence: 0.95 },
      total_amount:   { value: 1500.50,        confidence: 0.92 },
      vendor_name:    { value: 'Acme Corp',    confidence: 0.98 },
      notes:          { value: null,           confidence: 0.0  },
    };
    const results = service.validate(extracted, SCHEMA);
    expect(results.find(r => r.fieldName === 'invoice_number')?.isValid).toBe(true);
    expect(results.find(r => r.fieldName === 'total_amount')?.isValid).toBe(true);
    expect(results.find(r => r.fieldName === 'notes')?.isValid).toBe(true); // optional
  });

  it('should fail validation when required string field is empty', () => {
    const extracted = {
      invoice_number: { value: '', confidence: 0.1 },
      total_amount:   { value: 100, confidence: 0.9 },
      vendor_name:    { value: 'Corp', confidence: 0.9 },
    };
    const results = service.validate(extracted, SCHEMA);
    const invResult = results.find(r => r.fieldName === 'invoice_number');
    expect(invResult?.isValid).toBe(false);
    expect(invResult?.error).toBeDefined();
  });

  it('should fail when required number field is missing', () => {
    const extracted = {
      invoice_number: { value: 'INV-001', confidence: 0.9 },
      total_amount:   { value: null, confidence: 0.0 },
      vendor_name:    { value: 'Corp', confidence: 0.9 },
    };
    const results = service.validate(extracted, SCHEMA);
    expect(results.find(r => r.fieldName === 'total_amount')?.isValid).toBe(false);
  });

  it('computeAvgConfidence should average valid field confidences only', () => {
    const extracted = {
      invoice_number: { value: 'INV-001', confidence: 0.9 },
      total_amount:   { value: 100,       confidence: 0.8 },
      vendor_name:    { value: 'Corp',    confidence: 0.95 },
    };
    const valid = [
      { fieldName: 'invoice_number', value: 'INV-001', isValid: true },
      { fieldName: 'total_amount',   value: 100,       isValid: true },
      { fieldName: 'vendor_name',    value: 'Corp',    isValid: true },
    ];
    const avg = service.computeAvgConfidence(extracted, valid);
    expect(avg).toBeCloseTo((0.9 + 0.8 + 0.95) / 3, 2);
  });

  it('should return 0 confidence when all fields fail validation', () => {
    const extracted = { invoice_number: { value: null, confidence: 0 } };
    const invalid = [{ fieldName: 'invoice_number', value: null, isValid: false }];
    expect(service.computeAvgConfidence(extracted, invalid)).toBe(0);
  });
});
