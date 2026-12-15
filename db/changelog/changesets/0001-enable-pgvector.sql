--liquibase formatted sql

--changeset tamacomu:0001-enable-pgvector
CREATE EXTENSION IF NOT EXISTS vector;
--rollback DROP EXTENSION IF EXISTS vector;
