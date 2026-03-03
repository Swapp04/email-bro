#!/bin/bash

echo ""
echo "╔══════════════════════════════════════╗"
echo "║     Email Broadcaster - Launcher     ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Install it from https://nodejs.org"
    exit 1
fi

echo "📦 Installing server dependencies..."
cd server && npm install --silent
echo "✅ Server dependencies ready"

echo ""
echo "📦 Installing client dependencies..."
cd ../client && npm install --silent
echo "✅ Client dependencies ready"

echo ""
echo "🚀 Starting backend server on http://localhost:3001"
cd ../server && node index.js &
SERVER_PID=$!

sleep 1

echo "🌐 Starting frontend on http://localhost:3000"
cd ../client && npm start &
CLIENT_PID=$!

echo ""
echo "✅ Both services started!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop both."

trap "kill $SERVER_PID $CLIENT_PID 2>/dev/null; echo 'Stopped.'" SIGINT SIGTERM
wait
