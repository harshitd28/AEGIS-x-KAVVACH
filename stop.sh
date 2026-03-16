#!/usr/bin/env bash
pkill -f "uvicorn main:app" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
echo "AEGIS processes stopped."
