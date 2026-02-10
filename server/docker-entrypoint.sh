#!/bin/sh
set -e

echo "Pushing database schema..."
npx prisma db push --skip-generate --accept-data-loss

echo "Starting server..."
exec "$@"
