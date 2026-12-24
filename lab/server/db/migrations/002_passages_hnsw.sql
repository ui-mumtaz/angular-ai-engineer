-- Finds near neighbors without reading every row. Fast, and approximate: it can miss one.
create index passages_embedding on passages using hnsw (embedding vector_cosine_ops);
