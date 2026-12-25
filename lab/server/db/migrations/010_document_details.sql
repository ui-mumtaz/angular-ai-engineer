-- What the list of documents shows. Documents that were loaded before have no kind and no size: that's fine.
alter table documents
  add column title text,
  add column kind  text,
  add column bytes int;
