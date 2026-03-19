import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { SchemaField } from '../entities/extraction-schema.entity';

export interface ValidationResult {
  fieldName: string;
  value: any;
  isValid: boolean;
  error?: string;
}

@Injectable()
export class SchemaValidatorService {
  private readonly logger = new Logger(SchemaValidatorService.name);

  validate(
    extractedFields: Record<string, { value: any; confidence: number }>,
    schemaFields: SchemaField[],
  ): ValidationResult[] {
    return schemaFields.map((field) => {
      const extracted = extractedFields[field.name];
      const value = extracted?.value;

      // Build Zod validator for this field type
      let validator: z.ZodType;
      switch (field.type) {
        case 'number':  validator = field.required ? z.number() : z.number().optional(); break;
        case 'boolean': validator = field.required ? z.boolean() : z.boolean().optional(); break;
        case 'date':    validator = field.required ? z.string().min(1) : z.string().optional(); break;
        case 'array':   validator = field.required ? z.array(z.any()).min(1) : z.array(z.any()).optional(); break;
        default:        validator = field.required ? z.string().min(1) : z.string().optional(); break;
      }

      const result = validator.safeParse(value);
      return {
        fieldName: field.name,
        value,
        isValid: result.success,
        error: result.success ? undefined : result.error.issues[0]?.message,
      };
    });
  }

  computeAvgConfidence(
    extracted: Record<string, { value: any; confidence: number }>,
    validationResults: ValidationResult[],
  ): number {
    const validFields = validationResults.filter(r => r.isValid);
    if (validFields.length === 0) return 0;
    const total = validFields.reduce((sum, r) => {
      const conf = extracted[r.fieldName]?.confidence || 0;
      return sum + conf;
    }, 0);
    return total / validFields.length;
  }
}