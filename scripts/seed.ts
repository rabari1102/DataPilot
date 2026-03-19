/**
 * Seed script — creates demo project, extraction schema, and test documents
 * Run: npx ts-node -r tsconfig-paths/register scripts/seed.ts
 */
import { Client } from 'pg';
import * as crypto from 'crypto';

const client = new Client({
  host: process.env.DB_HOST || 'localhost', port: 5432,
  user: 'postgres', password: 'postgres', database: 'datapilot',
});

async function seed() {
  await client.connect();
  console.log('🌱 Seeding DataPilot...');

  const apiKey = crypto.randomBytes(32).toString('hex');
  const apiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

  await client.query(`
    INSERT INTO projects (id, name, webhook_url, api_key_hash, is_active)
    VALUES ($1, $2, $3, $4, true)
    ON CONFLICT DO NOTHING`,
    ['demo-proj-001', 'Demo Project', 'https://webhook.site/demo', apiKeyHash]
  );

  await client.query(`
    INSERT INTO extraction_schemas (id, project_id, name, document_type, fields, is_active)
    VALUES ($1, $2, $3, $4, $5, true)
    ON CONFLICT DO NOTHING`,
    [
      'schema-invoice-001', 'demo-proj-001', 'Invoice Schema', 'invoice',
      JSON.stringify([
        { name: 'invoice_number', type: 'string', required: true },
        { name: 'vendor_name',    type: 'string', required: true },
        { name: 'total_amount',   type: 'number', required: true },
        { name: 'invoice_date',   type: 'date',   required: true },
      ]),
    ]
  );

  console.log('✅ Demo project created');
  console.log(`🔑 API Key: ${apiKey}`);
  console.log('📋 Save this key for API requests!');
  await client.end();
}

seed().catch(console.error);
