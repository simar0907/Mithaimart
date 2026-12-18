-- Fourth database step: real photos instead of drawings. Run after 03-stock-checks.sql.
-- The photo files are listed in lib/photos.json and fetched when the site is built.
begin;

update public.products set image = '/photos/' || slug || '.jpg'
where image like '/products/%';

-- Festival boxes show photos of the sweets inside them.
update public.boxes set image = 'collage' where image like '/boxes/%';

commit;
