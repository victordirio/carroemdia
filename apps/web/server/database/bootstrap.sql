\set ON_ERROR_STOP on

SELECT 'Runtime role password must be supplied with -v runtime_password=...' WHERE :'runtime_password' IS NULL;
SELECT 'Migrator role password must be supplied with -v migrator_password=...' WHERE :'migrator_password' IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'carroemdia_runtime') THEN
    CREATE ROLE carroemdia_runtime NOINHERIT LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'carroemdia_migrator') THEN
    CREATE ROLE carroemdia_migrator NOINHERIT LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
END
$$;

ALTER ROLE carroemdia_runtime PASSWORD :'runtime_password';
ALTER ROLE carroemdia_migrator PASSWORD :'migrator_password';
ALTER ROLE carroemdia_runtime NOINHERIT LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE carroemdia_migrator NOINHERIT LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE, CREATE ON SCHEMA public TO carroemdia_migrator;
GRANT USAGE ON SCHEMA public TO carroemdia_runtime;
