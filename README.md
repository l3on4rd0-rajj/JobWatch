# Job Dispatcher MVP

API em Node.js para coletar vagas recentes, aplicar filtros por usuario e encaminhar oportunidades para destinos cadastrados.

## Stack

- Fastify
- Prisma + PostgreSQL
- BullMQ + Redis
- InfoJobs como primeiro provider
- WhatsApp Cloud API para entrega direta

## Passos iniciais

1. Configure o arquivo `.env`.
2. Suba PostgreSQL e Redis.
3. Rode `pnpm install`.
4. Rode `pnpm prisma:generate`.
5. Rode `pnpm prisma:migrate`.
6. Rode `pnpm dev`.

## Observacao

O projeto trata grupos de WhatsApp apenas como cadastro futuro. A API oficial hoje esta implementada para envio direto a numeros individuais.
