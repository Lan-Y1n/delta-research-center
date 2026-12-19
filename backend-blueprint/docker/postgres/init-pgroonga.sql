-- Delta Research Center — PostgreSQL 17 Initialization
-- Enables PGroonga for CJK (Chinese) full-text & fuzzy indexing.
-- Avoids pg_trgm, whose 3-gram ASCII assumptions fail on 1-2 character Chinese queries.
CREATE EXTENSION IF NOT EXISTS pgroonga;
