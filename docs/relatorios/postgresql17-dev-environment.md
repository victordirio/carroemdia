# PostgreSQL 17 Development Environment

## Ambiente Windows

- Windows: Windows 10 Pro
- Windows version: 1909
- OS build: 18363
- Architecture: 64-bit x64
- RAM: 16 GB
- Free disk: approximately 163 GB on C:
- CPU: Intel Core i5-7200U
- Hardware virtualization firmware: enabled
- SLAT: enabled
- HypervisorPresent: false
- WSL: unavailable in PATH
- Docker CLI/Desktop: unavailable
- Docker Desktop official support: incompatible with Windows 10 Pro 1909 build 18363
- Docker Desktop official requirements require Windows 10 22H2 build 19045 or newer, or Windows 11 supported build.
- Windows 10 1909 regular support ended; this build is outside Docker Desktop official support.

## Estratégia

Docker Desktop was not selected because the Windows build is outside the official Docker Desktop support matrix.

Native PostgreSQL 17 was selected from the official EDB Windows installer.

- Official source: PostgreSQL Windows downloads / EDB
- Installer: postgresql-17.12-4-windows-x64.exe
- PostgreSQL version: 17.12
- Server version number: 170012
- Installer SHA-256: `26f260324a9e78330f8d7b2d5cac2e2aab32c6662cf38a9f11bb78f1e20315e2`
- SHA-256 verified before installation.

## Instalação

The official installer created the default PostgreSQL cluster:

- Service: `postgresql-x64-17`
- Port: 5432
- Data: `C:\Program Files\PostgreSQL\17\data`
- Account: `NT AUTHORITY\NetworkService`

This default cluster was not modified or deleted.

The exclusive CarroEmDia cluster was created separately:

- Logical name: CarroEmDia PostgreSQL 17 Development
- Service: `carroemdia-postgresql-17-dev`
- Start type: Automatic
- Service account: `NT AUTHORITY\NetworkService`
- Port: 55432
- Listen address: 127.0.0.1 only
- Data directory: `C:\ProgramData\CarroEmDia\PostgreSQL\17\data`
- Encoding: UTF8
- Locale: C
- Timezone: UTC
- Authentication: SCRAM-SHA-256
- Password encryption: SCRAM-SHA-256

The custom cluster is exclusive to CarroEmDia development.

## Bases de dados

- `carroemdia_dev`: development and controlled migration application.
- `carroemdia_test`: integration/security test database.

Both databases:

- Exist independently.
- Use UTF8.
- Use collation C.
- Use timezone UTC.
- Are empty of functional CarroEmDia tables.
- Contain no production data.

The migration/runtime roles were not created in this phase.

## Credenciais

The initial administrator password was entered only in the official installer UI.

The custom cluster superuser password is stored locally outside the repository:

- `C:\Users\victo\AppData\Local\CarroEmDia\postgres-superuser.pw`
- `C:\Users\victo\AppData\Roaming\postgresql\pgpass.conf`

The files are outside the Git repository and contain no credentials in source control.

The pgpass file contains an escaped password because the generated password may contain colon/backslash characters.

No password or full connection string appears in this report.

## Validação

### Server

- `pg_isready -h 127.0.0.1 -p 55432`: accepting connections.
- PostgreSQL 17.12.
- `server_version`: 17.12.
- `server_version_num`: 170012.
- `listen_addresses`: 127.0.0.1.
- `port`: 55432.
- `timezone`: UTC.
- `password_encryption`: scram-sha-256.

### Databases

- `carroemdia_dev`: current database, UTC, UTF8.
- `carroemdia_test`: current database, UTC, UTF8.
- Both databases had zero public tables before migration application.

### Network

`netstat` showed:

- `127.0.0.1:55432 LISTENING`
- No `0.0.0.0:55432`
- No `[::]:55432`
- No public interface exposure.

### Persistence

- Created temporary table `carroemdia_persistence_marker`.
- Inserted marker `carroemdia-persistence-20270101`.
- Restarted `carroemdia-postgresql-17-dev`.
- Confirmed marker remained after restart.
- Removed only the temporary marker table.
- Confirmed public schema tables count zero in dev/test.

### Integrity

- Dev/test databases are independent.
- No functional CarroEmDia schema was applied.
- No migration was applied.
- No RLS policy was activated.
- No runtime/migrator role was created.

## Operação

Start:

```powershell
Start-Service carroemdia-postgresql-17-dev
```

Stop:

```powershell
Stop-Service carroemdia-postgresql-17-dev
```

Status:

```powershell
Get-Service carroemdia-postgresql-17-dev
sc.exe query carroemdia-postgresql-17-dev
```

Readiness:

```powershell
& 'C:\Program Files\PostgreSQL\17\bin\pg_isready.exe' -h 127.0.0.1 -p 55432 -d postgres -U postgres
```

psql with local pgpass:

```powershell
$env:PGPASSFILE="$env:APPDATA\postgresql\pgpass.conf"
& 'C:\Program Files\PostgreSQL\17\bin\psql.exe' -h 127.0.0.1 -p 55432 -U postgres -d postgres -w
```

Version:

```sql
SELECT version();
SHOW server_version;
SHOW server_version_num;
```

Restart:

```powershell
Restart-Service carroemdia-postgresql-17-dev
```

Logs:

```powershell
Get-ChildItem 'C:\ProgramData\CarroEmDia\PostgreSQL\17\data\log' -Recurse -File
Get-Content 'C:\ProgramData\CarroEmDia\PostgreSQL\17\data\log\<log-file>' -Tail 100
```

Local backup:

```powershell
& 'C:\Program Files\PostgreSQL\17\bin\pg_dump.exe' -h 127.0.0.1 -p 55432 -U postgres -d carroemdia_dev -Fc -f C:\Users\victo\Desktop\carroemdia_dev.backup
```

The backup command uses the local pgpass file and does not place the password in the command line.

## Git

- Branch: main
- Worktree: pending changes preserved.
- Pending security changes from Prompt 10.2 remain uncommitted.
- `drizzle.config.ts` and `package.json` pending changes from Prompt 10.1 remain uncommitted.
- No commit or push performed.
- No secret was added to Git.

## Próximo passo

Prompt 10.4: apply migrations with `carroemdia_migrator`, create and validate runtime/migrator roles, run real PostgreSQL 17 RLS tests, and validate transactions/pooling.
