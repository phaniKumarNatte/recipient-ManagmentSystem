// Loaded by Jest (setupFiles) before every test file.
// Safe placeholder values so shared/config validates without a real .env file.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI =
  process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/recipient_management_test_unused';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5173';
