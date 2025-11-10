#!/bin/bash
# Start Backend Script
# This script ensures port 3001 is free before starting

cd "$(dirname "$0")/../backend"

echo "🔍 Checking port 3001..."
if lsof -ti:3001 > /dev/null 2>&1; then
    echo "⚠️  Port 3001 is in use. Killing existing process..."
    lsof -ti:3001 | xargs kill -9 2>/dev/null
    sleep 2
fi

echo "✅ Starting backend on port 3001..."
PORT=3001 npm run start:dev

