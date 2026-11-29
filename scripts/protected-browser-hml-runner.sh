#!/bin/sh
set -eu
export HOME=/tmp
PGROOT=$(mktemp -d /tmp/avante-browser.XXXXXX)
PGBIN=$(pg_config --bindir)
chown postgres:postgres "$PGROOT"
cleanup(){ runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGROOT/data" -m fast -w stop >/dev/null 2>&1 || true; rm -rf "$PGROOT"; }
trap cleanup EXIT
runuser -u postgres -- "$PGBIN/initdb" -D "$PGROOT/data" --auth-local=trust --auth-host=scram-sha-256 >/dev/null
runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGROOT/data" -o "-h 127.0.0.1 -p 5432 -k $PGROOT" -w start >/dev/null
runuser -u postgres -- "$PGBIN/psql" -h "$PGROOT" -d postgres -v ON_ERROR_STOP=1 -c "CREATE ROLE clicksign_ci LOGIN PASSWORD 'fixture-only'" >/dev/null
runuser -u postgres -- "$PGBIN/createdb" -h "$PGROOT" -O clicksign_ci clicksign_ci
cd /opt/contract-hml
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp LANG=C CI=true VITE_AVANTE_MANUAL_CONTRACT_HML=false VITE_AVANTE_PROTECTED_CONTRACT_HML=false npm run build
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp LANG=C CI=true node node_modules/@playwright/test/cli.js test --config=tests/manual-contract-hml.config.mjs --reporter=line protected-contract-current-api.spec.mjs protected-contract-ui.spec.mjs
echo 'AVANTE_PROTECTED_BROWSER_HML_PASS synthetic_only=true real_dispatches=0'
