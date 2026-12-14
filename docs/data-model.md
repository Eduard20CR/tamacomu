# Data model

No tables exist yet. This is the agreed model of what the game stores. Each task that builds a table adds its exact columns and types here.

```mermaid
erDiagram
  USERS ||--o{ GUMMIES : "owns"
  GUMMIES ||--o{ MEMORIES : "keeps"
  GUMMIES ||--o{ AFFINITIES : "feels"

  USERS {
    uuid id PK
    string cognito_sub UK
  }

  GUMMIES {
    uuid id PK
    uuid user_id FK
    string name
    string personality "friendly|shy|violent|grumpy"
    string quirk
    string look
    int hunger
    int cleanliness
    int fun
    int health
    string state "ALIVE|DEAD|BURIED|RELEASED"
  }

  MEMORIES {
    uuid id PK
    uuid gummy_id FK
    string content
    vector embedding "added with RAG"
  }

  AFFINITIES {
    uuid gummy_id FK "who feels it"
    string target "the User or another Gummy"
    int value "-100 to 100"
  }
```

## Entities

| Entity | Why it exists |
|--------|---------------|
| USERS | The person who logs in with Cognito. Every Gummy belongs to one User. |
| GUMMIES | Each Gummy: what it was born with (name, Personality, Quirk, look), its Needs and Health, and whether it is alive, dead, buried or released. A dead Gummy keeps its place until it is buried. |
| MEMORIES | What each Gummy lived, did, saw or was told, kept by that Gummy alone. Embeddings are added when the RAG epic starts. |
| AFFINITIES | How much a Gummy likes the User or another Gummy, one direction per row, from -100 to 100, starting at 0. |
