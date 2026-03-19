export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    name: process.env.DB_NAME || 'datapilot',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  s3: {
    endpoint:  process.env.S3_ENDPOINT   || 'http://localhost:9000',
    accessKey: process.env.S3_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.S3_SECRET_KEY || 'minioadmin',
    bucket:    process.env.S3_BUCKET     || 'datapilot-documents',
    region:    process.env.S3_REGION     || 'us-east-1',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model:  process.env.OPENAI_MODEL   || 'gpt-4o',
  },
  jwt: {
    secret:    process.env.JWT_SECRET     || 'change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  extraction: {
    confidenceThreshold: parseFloat(process.env.CONFIDENCE_REVIEW_THRESHOLD || '0.85'),
    maxFileSizeMb:       parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10),
  },
});
