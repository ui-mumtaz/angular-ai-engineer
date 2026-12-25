-- Who may see a document. This never comes from the file itself: a file is written by somebody, and permissions are decided by us.
alter table documents
  add column customer_id text,                          -- null: for every customer
  add column audience    text not null default 'staff'  -- if somebody forgets it, the document is hidden, and not public
    check (audience in ('customers', 'staff'));
create index documents_customer on documents (customer_id);

-- Our own help pages are public. Old uploads have no known owner, so they stay hidden until a person has decided.
update documents set audience = 'customers' where file not like '%/%' and file not like 'staff-%';
