# Data model

```mermaid
erDiagram
  USERS ||--o{ ORDERS : "places"

  USERS {
    uuid id PK
    varchar(320) email UK
    timestamptz created_at
  }

  ORDERS {
    uuid id PK
    uuid user_id FK
    varchar(20) status "PENDING|PAID|CANCELLED"
    timestamptz created_at
  }
```

## Entities

| Entity | Why it exists |
|--------|---------------|
| {ENTITY} | {What it stores and why the app needs it} |
