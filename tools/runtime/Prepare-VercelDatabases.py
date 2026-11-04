"""Initialize the two newly provisioned synthetic databases and prepare server variables."""
import base64
import json
import os
from pathlib import Path
import secrets
import subprocess
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[2]
runtime = root / '.runtime'
values = {}
for line in (runtime / 'vercel-production.env.local').read_text(encoding='utf-8-sig').splitlines():
    if line and not line.startswith('#') and '=' in line:
        key, value = line.split('=', 1)
        values[key] = json.loads(value) if value.startswith('"') else value
required = ['DATABASE_URL_UNPOOLED', 'PGUSER', 'PGPASSWORD', 'CLINIC_DATABASE_URL_UNPOOLED', 'CLINIC_PGUSER', 'CLINIC_PGPASSWORD']
assert all(values.get(key) for key in required), 'Faltan variables de las bases provisionadas'
main = urlsplit(values['DATABASE_URL_UNPOOLED'])
clinic = urlsplit(values['CLINIC_DATABASE_URL_UNPOOLED'])
assert main.hostname != clinic.hostname, 'Las bases deben permanecer separadas'
private_file = runtime / 'vercel-server.private.json'
private = json.loads(private_file.read_text()) if private_file.exists() else {
    'readerPassword': secrets.token_urlsafe(32),
    'jwtSecret': base64.b64encode(secrets.token_bytes(64)).decode(),
}
private_file.write_text(json.dumps(private), encoding='utf-8')
psql = Path(os.environ['LOCALAPPDATA']) / 'CONTIGO/runtime/pgsql/bin/psql.exe'
env = {**os.environ, 'PGHOST': clinic.hostname, 'PGPORT': str(clinic.port or 5432),
       'PGDATABASE': clinic.path.lstrip('/'), 'PGUSER': values['CLINIC_PGUSER'],
       'PGPASSWORD': values['CLINIC_PGPASSWORD'], 'PGSSLMODE': 'require', 'PGCONNECT_TIMEOUT': '25'}

def execute(arguments, sql=None):
    result = subprocess.run([str(psql), '-X', '-q', '-v', 'ON_ERROR_STOP=1', *arguments],
                            input=sql, capture_output=True, text=True, encoding='utf-8', errors='replace', env=env)
    if result.returncode:
        error = result.stderr
        for secret in [values['CLINIC_PGPASSWORD'], private['readerPassword']]:
            error = error.replace(secret, '[redacted]')
        raise RuntimeError(error)
    return result.stdout.strip()

for filename in ['001_schema.sql', '002_seed.sql', '003_integration_views.sql']:
    execute(['-f', str(root / 'clinic-db' / filename)])
    print('Aplicado ' + filename)
database = clinic.path.lstrip('/').replace('"', '""')
execute([], f"""
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='contigo_clinic_reader') THEN
    CREATE ROLE contigo_clinic_reader LOGIN PASSWORD '{private['readerPassword']}';
  END IF;
END $$;
GRANT CONNECT ON DATABASE "{database}" TO contigo_clinic_reader;
GRANT USAGE ON SCHEMA clinic TO contigo_clinic_reader;
GRANT SELECT ON clinic.contigo_prescriptions, clinic.contigo_appointments, clinic.contigo_profiles TO contigo_clinic_reader;
""")
env['PGUSER'] = 'contigo_clinic_reader'
env['PGPASSWORD'] = private['readerPassword']
counts = execute(['-t', '-A', '-c', 'SELECT (SELECT count(*) FROM clinic.contigo_prescriptions), (SELECT count(*) FROM clinic.contigo_appointments), (SELECT count(*) FROM clinic.contigo_profiles)'])
print('Lectura clínica restringida verificada. Conteos ' + counts)
assert execute(['-t', '-A', '-c', "SELECT has_table_privilege(current_user,'clinic.patients','INSERT')"]) == 'f'

def jdbc(url):
    return f'jdbc:postgresql://{url.hostname}:{url.port or 5432}{url.path}?sslmode=require'

server = {
    'PORT': '8080', 'SERVER_ADDRESS': '0.0.0.0', 'SERVER_FORWARD_HEADERS_STRATEGY': 'framework',
    'SPRING_DATASOURCE_URL': jdbc(main), 'SPRING_DATASOURCE_USERNAME': values['PGUSER'],
    'SPRING_DATASOURCE_PASSWORD': values['PGPASSWORD'], 'SPRING_DATASOURCE_DRIVER': 'org.postgresql.Driver',
    'SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE': '3', 'JWT_SECRET': private['jwtSecret'],
    'CLINICAL_PROVIDER_MODE': 'database', 'CLINIC_DB_URL': jdbc(clinic),
    'CLINIC_DB_USERNAME': 'contigo_clinic_reader', 'CLINIC_DB_PASSWORD': private['readerPassword'],
    'CLINIC_DB_DRIVER': 'org.postgresql.Driver', 'CLINIC_ORGANIZATION_ID': 'clinic_demo',
    'CLINIC_SYNC_ENABLED': 'true', 'CLINIC_SYNC_ON_STARTUP': 'true', 'CLINIC_SYNC_INTERVAL_MS': '60000',
    'VITE_USE_MOCKS': 'false', 'VITE_API_BASE_URL': '/api/v1',
}
(runtime / 'vercel-server-env.private.json').write_text(json.dumps(server), encoding='utf-8')
print('Variables preparadas en almacenamiento local excluido de Git')
