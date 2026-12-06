
#!/usr/bin/env bash
set -euo pipefail

# Check PostgreSQL client availability
if ! command -v psql >/dev/null 2>&1; then
    echo "Error: psql not found. Check your PostgreSQL installation."
    exit 1
fi

# Start PostgreSQL service if necessary
if ! systemctl is-active --quiet postgresql; then
    echo "Starting PostgreSQL service..."
    sudo systemctl start postgresql
fi

# Wait for PostgreSQL to become available
for i in {1..15}; do
    if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
        break
    fi

    if [ "$i" -eq 15 ]; then
        echo "Error: PostgreSQL is not responding on port 5432."
        exit 1
    fi

    sleep 1
done

echo "PostgreSQL service is running."
echo "Initializing MiniNet database..."

sudo -u postgres psql -v ON_ERROR_STOP=1 <<'SQL'
SELECT 'CREATE ROLE mininet WITH LOGIN PASSWORD ''mininet'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mininet')
\gexec

ALTER ROLE mininet WITH LOGIN PASSWORD 'mininet';

SELECT 'CREATE DATABASE mininet OWNER mininet'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mininet')
\gexec

ALTER DATABASE mininet OWNER TO mininet;
SQL

echo "MiniNet database initialized successfully."
