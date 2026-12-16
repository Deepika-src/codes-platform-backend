# CODES-PLATFORM Backend

NestJS API with PostgreSQL and Prisma.

## Local setup

```powershell
cd F:\CODES-PLATFORM\backend
npm install
Copy-Item .env.example .env
npm exec prisma migrate deploy
npm exec prisma generate
npm run start:dev
```

The API listens on `http://localhost:3000` by default. See the root
[project README](../README.md) for complete environment, API, migration,
security, and deployment documentation.
