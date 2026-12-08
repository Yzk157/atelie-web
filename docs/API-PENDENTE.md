# Endpoints que faltam no backend

O frontend já está pronto para estes módulos. Hoje eles funcionam com dados salvos no navegador
(`src/lib/api/mock/db.ts`). Quando o endpoint existir, basta trocar a flag em
`src/lib/api/mode.ts` → `BACKEND_READY.<módulo> = true`: cada arquivo em `src/lib/api/` já tem a
implementação HTTP (`real`) com as rotas abaixo.

Convenções seguidas (iguais às rotas atuais): JSON, `Authorization: Bearer <token>`, listas em
`{ "data": [...] }`, erros em `{ "error": string, "issues"?: [] }`, escopo sempre pelo `businessId`
do token. Valores em **centavos** (inteiro) e datas em ISO 8601.

## 1. Sessão e empresa
| Método | Rota | Para quê |
|---|---|---|
| GET | `/api/auth/me` | Recarregar usuário + empresa a partir do token (hoje o usuário fica salvo no navegador). |
| GET / PUT | `/api/business` | Nome da empresa. O login não devolve `businessName`, então hoje só aparece o nome digitado no cadastro, neste navegador. |
| POST | `/api/auth/logout` ou refresh token | Opcional: invalidar/renovar token. |

Sugestão: incluir `token` na resposta de `POST /api/auth/register` (hoje o front faz login logo depois) e `email` no objeto `user`.

## 2. Equipe — `src/lib/api/team.ts`
Hoje só dá para criar o(a) proprietário(a). Permissão sugerida: owner/admin (só owner cria admin).
| Método | Rota | Corpo |
|---|---|---|
| GET | `/api/users` | → `{ data: TeamMember[] }` |
| POST | `/api/users` | `{ name, email, role, active, password }` |
| PUT | `/api/users/{id}` | `{ name, email, role, active, password? }` |
| DELETE | `/api/users/{id}` | 204 |

`TeamMember = { id, name, email, role: "owner"|"admin"|"employee"|"professional", active }`

## 3. Serviços — `src/lib/api/services.ts`
Ver: todos. Gerenciar: owner/admin.
| Método | Rota |
|---|---|
| GET | `/api/services` |
| POST | `/api/services` |
| PUT | `/api/services/{id}` |
| DELETE | `/api/services/{id}` |

`Service = { id, name, description, durationMinutes, priceCents, color: "plum"|"rose"|"amber"|"emerald"|"sky"|"violet", active }`

## 4. Agendamentos — `src/lib/api/appointments.ts`
Ver: todos (professional só os próprios). Gerenciar: owner/admin/employee.
| Método | Rota |
|---|---|
| GET | `/api/appointments?from=ISO&to=ISO&professionalId=` |
| POST | `/api/appointments` |
| PUT | `/api/appointments/{id}` |
| PATCH | `/api/appointments/{id}/status` — `{ status }` |
| DELETE | `/api/appointments/{id}` |

`Appointment = { id, clientId, serviceId, professionalId, startsAt, endsAt, status: "scheduled"|"confirmed"|"completed"|"cancelled"|"no_show", priceCents, notes }`

Regras sugeridas: calcular `endsAt` pela duração do serviço; recusar conflito de horário do mesmo profissional (409);
ao mudar para `completed`, criar automaticamente a receita (`transaction` com `appointmentId`) — o front já se comporta assim.

## 5. Financeiro — `src/lib/api/finance.ts`
Permissão sugerida: owner/admin.
| Método | Rota |
|---|---|
| GET | `/api/transactions?from=ISO&to=ISO` |
| POST | `/api/transactions` |
| PUT | `/api/transactions/{id}` |
| DELETE | `/api/transactions/{id}` |
| GET | `/api/finance/summary?from=ISO&to=ISO` |

`Transaction = { id, type: "income"|"expense", description, category, amountCents, date, paymentMethod: "pix"|"cash"|"credit"|"debit"|"transfer"|"other", paid, appointmentId? }`

`FinanceSummary = { incomeCents, expenseCents, balanceCents, pendingCents, monthly: [{ month: "AAAA-MM", incomeCents, expenseCents }] (6 meses até o fim do período), byCategory: [{ category, type, amountCents }] }`

## 6. Melhorias nas rotas que já existem
- `GET /api/clients`: paginação e busca (`?q=&page=`) para negócios com muitos clientes; `GET /api/clients/{id}`.
- `POST/PUT /api/clients`: devolver `created_at`/`updated_at` como no GET.
- Ao excluir cliente com agendamentos: definir regra (bloquear com 409 ou manter histórico).
