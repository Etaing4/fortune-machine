#!/bin/bash
# Installs dependencies so tests, type-checking, and the build work
# immediately in Claude Code on the web sessions.
set -euo pipefail

# Local machines manage their own node_modules; only the web container
# starts from a bare clone.
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

# `npm install` rather than `npm ci` so the cached container layer is
# reused across sessions instead of rebuilt from scratch.
npm install --no-audit --no-fund
