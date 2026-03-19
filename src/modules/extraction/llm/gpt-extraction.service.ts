import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { SchemaField } from '../entities/extraction-schema.entity';

export interface ExtractionResult {
  fields: Record<string, { value: any; confidence: number; sourceText?: string }>;
  tokensUsed: number;
  modelUsed: string;
}

@Injectable()
export class GptExtractionService {
  private readonly openai: OpenAI;
  private readonly logger = new Logger(GptExtractionService.name);

  constructor(private config: ConfigService) {
    this.openai = new OpenAI({ apiKey: config.get<string>('openai.apiKey') });
  }

  async extract(ocrText: string, schemaFields: SchemaField[], documentType: string): Promise<ExtractionResult> {
    const model = this.config.get<string>('openai.model', 'gpt-4o');

    // Build function spec from schema fields
    const properties: Record<string, any> = {};
    const required: string[] = [];

    for (const field of schemaFields) {
      properties[field.name] = {
        type: field.type === 'number' ? 'number' : field.type === 'boolean' ? 'boolean' : 'string',
        description: field.description || `Extract the ${field.name} from the document`,
      };
      properties[`${field.name}_confidence`] = {
        type: 'number',
        description: `Confidence score (0.0-1.0) for ${field.name} extraction`,
      };
      if (field.required) required.push(field.name);
    }

    const response = await this.openai.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `You are a document extraction specialist. Extract structured data from ${documentType} documents. For each field, also provide a confidence score (0.0-1.0) indicating how certain you are about the extracted value.`,
        },
        {
          role: 'user',
          content: `Extract the following fields from this document text:\n\n---\n${ocrText.substring(0, 8000)}\n---`,
        },
      ],
      functions: [{
        name: 'extract_document_fields',
        description: `Extract structured fields from a ${documentType} document`,
        parameters: { type: 'object', properties, required },
      }],
      function_call: { name: 'extract_document_fields' },
      temperature: 0.1,
    });

    const tokensUsed = response.usage?.total_tokens || 0;
    const fnCall = response.choices[0]?.message?.function_call;
    if (!fnCall?.arguments) throw new Error('GPT-4o did not return function call arguments');

    const raw = JSON.parse(fnCall.arguments);
    const fields: ExtractionResult['fields'] = {};

    for (const field of schemaFields) {
      const value = raw[field.name];
      const confidence = raw[`${field.name}_confidence`] ?? 0.5;
      fields[field.name] = {
        value: value ?? null,
        confidence: Math.min(Math.max(confidence, 0), 1),
        sourceText: undefined,
      };
    }

    this.logger.log(`GPT-4o extraction complete: ${schemaFields.length} fields, ${tokensUsed} tokens`);
    return { fields, tokensUsed, modelUsed: model };
  }
}