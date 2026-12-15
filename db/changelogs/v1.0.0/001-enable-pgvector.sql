--liquibase formatted sql

--changeset tamagumi:001-enable-pgvector
CREATE EXTENSION IF NOT EXISTS vector;
--rollback DROP EXTENSION IF EXISTS vector;
