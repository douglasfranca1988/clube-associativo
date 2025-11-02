# Backend - Sistema de Gestão para Clube Associativo (esqueleto)

Stack
- Node.js + TypeScript
- Express
- Prisma (Postgres)
- JWT auth (access + refresh token)
- Docker (opcional)

Arquivos incluídos
- package.json, tsconfig.json
- prisma/schema.prisma (models principais)
- src/server.ts, src/app.ts
- src/routes: auth, associates, venues, events, payments
- src/controllers simples
- src/middleware/auth.ts (JWT guard)
- Dockerfile, .env.example

Como rodar localmente
1. Configure Postgres (local ou Docker) e crie DATABASE_URL.
2. Copie .env.example para .env e atualize DATABASE_URL e JWT secrets.
3. Instale dependências:
   npm install
4. Gere client do Prisma:
   npx prisma generate
5. Rode migrate (ou aplique schema manualmente):
   npx prisma migrate dev --name init
6. Inicie em modo dev:
   npm run dev

Endpoints principais (inicial)
- POST /api/auth/register -> { email, password, fullName } => cria user e retorna tokens
- POST /api/auth/login -> { email, password } => { accessToken, refreshToken }
- POST /api/auth/refresh -> { refreshToken } => novo accessToken
- GET /api/associates -> lista (autenticado)
- POST /api/associates -> cria associado
- GET /api/venues -> lista locais
- POST /api/venues -> cria venue
- GET /api/events?start=&end= -> lista eventos por período
- POST /api/events -> cria evento (verifica overlaps básicos)
- POST /api/payments -> registra pagamento

Notas
- Este é um esqueleto inicial; regras de negócio, validações e testes adicionais são necessários para produção.
- Tokens de refresh estão armazenados no DB (model RefreshToken) para permitir revogação.
