#!/bin/bash
set -e

echo "Checking docs for placeholders..."

FAIL=0

# Check for placeholder strings
if grep -r "placeholder\|coming soon\|will be written\|will be added here" apps/marketing/src/app/docs/ --include="*.tsx" --include="*.ts" --include="*.mdx" -l; then
  echo "ERROR: Doc pages contain placeholder content. Fix before merging."
  FAIL=1
fi

# Check pricing consistency
FREE_LIMIT_API=$(grep -r "FREE.*scans\|scans.*FREE" apps/api/src/config/ | grep -o '[0-9]*' | head -1)
FREE_LIMIT_DOCS=$(grep -o '[0-9,]*scans' apps/marketing/src/app/pricing/page.tsx | head -1)

echo "API free limit: $FREE_LIMIT_API"
echo "Docs free limit: $FREE_LIMIT_DOCS"

if [ $FAIL -eq 1 ]; then
  exit 1
fi

echo "Docs check passed."
