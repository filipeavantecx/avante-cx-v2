#!/bin/sh
set -eu
export HOME=/tmp
PGROOT=$(mktemp -d /tmp/avante-manual-lab.XXXXXX)
PGBIN=$(pg_config --bindir)
chown postgres:postgres "$PGROOT"
cleanup(){
 runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGROOT/data" -m fast -w stop >/dev/null 2>&1 || true
 rm -rf "$PGROOT"
}
trap cleanup EXIT
runuser -u postgres -- "$PGBIN/initdb" -D "$PGROOT/data" --auth-local=trust --auth-host=scram-sha-256 >/dev/null
runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGROOT/data" -o "-h 127.0.0.1 -p 5432 -k $PGROOT" -w start >/dev/null
runuser -u postgres -- "$PGBIN/psql" -h "$PGROOT" -d postgres -v ON_ERROR_STOP=1 -c "CREATE ROLE clicksign_ci LOGIN PASSWORD 'fixture-only'" >/dev/null
runuser -u postgres -- "$PGBIN/createdb" -h "$PGROOT" -O clicksign_ci clicksign_ci
cd /opt/avante-lab
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp LANG=C AVANTE_LOCAL_CONTRACT_DEMO=true node scripts/start-manual-hml.mjs &
child=$!
trap 'kill -TERM "$child" 2>/dev/null || true; wait "$child" || true; exit 0' TERM INT
wait "$child"
