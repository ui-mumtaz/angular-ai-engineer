-- The words of each passage, prepared for the word search. PostgreSQL fills this column itself, also for the rows that are already there.
-- A word in a heading (A) counts more than a word in the text (B).
alter table passages add column words tsvector generated always as (
  setweight(to_tsvector('english', title || ' ' || section), 'A') || setweight(to_tsvector('english', body), 'B')
) stored;
create index passages_words on passages using gin (words);
create index passages_meta on passages using gin (meta jsonb_path_ops);
