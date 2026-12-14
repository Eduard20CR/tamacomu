# The database lives on Neon, outside AWS

The database is Postgres with pgvector, hosted on Neon, even though the rest of the app (login with Cognito, hosting) runs on AWS. Neon has a free tier and includes pgvector, while RDS costs money from day one; one Postgres holds both the game's data and the Gummies' memory embeddings, so we do not need a separate vector database.
