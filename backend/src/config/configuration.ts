// backend/src/config/configuration.ts
export default () => ({
  database: {
    url: process.env.DATABASE_URL,
  },
    jwt: {
    secret: process.env.JWT_SECRET || 'super-secret-jwt-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  email: {
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM || 'noreply@ratingsplatform.com',
  },
  app: {
    port: parseInt(process.env.PORT) || 3000,
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
    nodeEnv: process.env.NODE_ENV || 'development',
  },
});