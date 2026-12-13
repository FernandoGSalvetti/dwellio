# Architecture & Data Model — Dwellio (MVP v1)

## 1. High-Level Architecture

```mermaid
flowchart LR
    App["Mobile App (React Native / Expo)"] <-->|HTTPS / JSON| API["Back-end API + Cron Job (Fastify / TS)"]
    API <-->|SQL / Drizzle ORM| DB[("PostgreSQL")]
    API -->|POST Push Payload| Expo["Expo Push Service (FCM / APNs)"]
    Expo -.->|Remote Push Notification| App
```

### Tech Stack
- **Monorepo:** `apps/mobile`, `apps/api`, `docs/`
- **Mobile:** React Native, Expo, TypeScript, TanStack Query, Zustand, Context API, Expo Notifications
- **Back-end:** Fastify, TypeScript, Zod, Drizzle ORM, PostgreSQL (Docker Compose), `node-cron`, Vitest (unit + integration via `fastify.inject()`)

### Key Architectural Decisions
- **Remote Push Notifications (Expo Push Service):** Chosen over local-only notifications so household members receive reminders even when the app is closed or when another member creates a task.
- **Broadcast to Household Members:** Due-soon reminders are sent to all members of the household (`household_members`) for shared visibility.
- **Idempotent Notification Dispatch:** A scheduled Cron Job checks tasks approaching `due_at` where `completed_at IS NULL` and `notified_at IS NULL`, then marks `notified_at` upon dispatch to prevent duplicate pushes.

---

## 2. Data Model (ERD)

```mermaid
erDiagram
    users ||--o{ household_members : "belongs to"
    households ||--o{ household_members : "has"
    households ||--o{ tasks : "owns"
    users ||--o{ tasks : "assigned to"
    users ||--o{ push_tokens : "registers"

    users {
        uuid id PK
        text name
        text email UK
        text password_hash
        timestamptz created_at
    }

    households {
        uuid id PK
        text name
        text invite_code UK
        timestamptz created_at
    }

    household_members {
        uuid household_id PK,FK
        uuid user_id PK,FK
        timestamptz joined_at
    }

    tasks {
        uuid id PK
        uuid household_id FK
        uuid assigned_to_user_id FK
        text title
        timestamptz due_at
        timestamptz notified_at
        timestamptz completed_at
        timestamptz created_at
    }

    push_tokens {
        uuid id PK
        uuid user_id FK
        text expo_push_token UK
        timestamptz created_at
    }
```

---

## 3. REST API Contracts (MVP v1)

### Auth & Push Tokens
- `POST /auth/register` — Create user account
- `POST /auth/login` — Authenticate and receive session/token
- `POST /auth/logout` — Revoke session
- `POST /me/push-tokens` — Register or update device Expo Push Token

### Households
- `POST /home` — Create a new household
- `POST /home/invites` — Generate or regenerate household invite code/link
- `POST /home/invites/apply` — Join a household using an invite code

### Tasks
- `GET /home/tasks` — List all household tasks (supports `?assignedTo=me`)
- `POST /home/tasks` — Create a new household task
- `PATCH /home/tasks/:id` — Partially update a task (e.g., edit details or mark `completed_at`)
- `DELETE /home/tasks/:id` — Delete a task
