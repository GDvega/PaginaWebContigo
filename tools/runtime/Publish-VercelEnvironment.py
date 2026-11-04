"""Send production environment values through stdin without putting secrets in arguments."""
import concurrent.futures
import json
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parents[2]
values = json.loads((root / '.runtime/vercel-server-env.private.json').read_text())
npx = shutil.which('npx.cmd')
secrets = {'SPRING_DATASOURCE_URL', 'SPRING_DATASOURCE_PASSWORD', 'JWT_SECRET', 'CLINIC_DB_URL', 'CLINIC_DB_PASSWORD'}

def publish(item):
    key, value = item
    result = subprocess.run([npx, '--yes', 'vercel@65.11.0', 'env', 'add', key, '--environment', 'production',
                             '--type', 'secret' if key in secrets else 'config', '--project', 'paginawebcontigo',
                             '--scope', 'gdvegas-projects', '--yes', '--json'], input=value, capture_output=True,
                            text=True, encoding='utf-8', errors='replace', cwd=root)
    if result.returncode:
        detail = result.stdout + result.stderr
        for private in values.values():
            if len(private) > 15:
                detail = detail.replace(private, '[redacted]')
        raise RuntimeError(key + ' ' + detail)
    print('Configurado ' + key)

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(publish, values.items()))
