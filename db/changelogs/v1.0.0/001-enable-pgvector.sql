--liquibase formatted sql

--changeset tamacomu:001-enable-pgvector
CREATE EXTENSION IF NOT EXISTS vector;
--rollback DROP EXTENSION IF EXISTS vector;
