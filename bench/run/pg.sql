CREATE TEMP TABLE t (n serial, x text);
COPY t (x) FROM '/tmp/eightorten/in' (DELIMITER '|');
SELECT CASE WHEN pg_input_is_valid(x, 'inet') THEN host(x::inet) ELSE '-' END FROM t ORDER BY n;
