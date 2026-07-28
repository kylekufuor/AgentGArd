#!/bin/bash
set -euo pipefail

# Run from the repo root regardless of where the script is invoked from.
cd "$(dirname "$0")/.."

DOCS_DIR="apps/marketing/src/app/docs"
PLANS_FILE="apps/api/src/config/plans.ts"
PRICING_FILE="apps/marketing/src/app/pricing/page.tsx"

FAIL=0

fail() {
  echo "ERROR: $1"
  FAIL=1
}

echo "Checking docs for placeholders..."

# ---------------------------------------------------------------------------
# 1. Every path this script asserts on must exist. A check that silently skips
#    a missing file is worse than no check at all: it reports success.
# ---------------------------------------------------------------------------
for path in "$DOCS_DIR" "$PLANS_FILE" "$PRICING_FILE"; do
  if [ ! -e "$path" ]; then
    fail "expected path does not exist: $path (this check cannot run)"
  fi
done

if [ "$FAIL" -eq 1 ]; then
  exit 1
fi

# ---------------------------------------------------------------------------
# 2. Placeholder content in the public docs.
# ---------------------------------------------------------------------------
if grep -rniE "placeholder|coming soon|will be written|will be added here" \
  "$DOCS_DIR" --include="*.tsx" --include="*.ts" --include="*.mdx" -l; then
  fail "doc pages contain placeholder content (files listed above). Fix before merging."
fi

# ---------------------------------------------------------------------------
# 3. Free plan scan limit: what the API enforces vs what the site advertises.
#    Source of truth is PLANS.FREE.includedScans in apps/api/src/config/plans.ts.
# ---------------------------------------------------------------------------
normalize_number() {
  # Strip commas, underscores and surrounding whitespace.
  printf '%s' "$1" | tr -d ',_ \t\n\r'
}

is_positive_integer() {
  case "$1" in
    "" | *[!0-9]*) return 1 ;;
    *) return 0 ;;
  esac
}

# Extract from the FREE block of the typed plan config.
FREE_LIMIT_API_RAW=$(
  awk '/^[[:space:]]*FREE:[[:space:]]*\{/,/^[[:space:]]*\},/' "$PLANS_FILE" |
    grep -m1 'includedScans:' |
    grep -oE '[0-9][0-9_,]*' |
    head -1 || true
)

# Extract from the Free plan block of the public pricing page.
FREE_LIMIT_DOCS_RAW=$(
  awk '/name:[[:space:]]*"Free"/,/^[[:space:]]*\},/' "$PRICING_FILE" |
    grep -m1 -oE '[0-9][0-9_,]*[[:space:]]+scans' |
    grep -oE '[0-9][0-9_,]*' |
    head -1 || true
)

FREE_LIMIT_API=$(normalize_number "${FREE_LIMIT_API_RAW:-}")
FREE_LIMIT_DOCS=$(normalize_number "${FREE_LIMIT_DOCS_RAW:-}")

echo "API free limit:  ${FREE_LIMIT_API:-<not found>}"
echo "Docs free limit: ${FREE_LIMIT_DOCS:-<not found>}"

if ! is_positive_integer "$FREE_LIMIT_API"; then
  fail "could not extract PLANS.FREE.includedScans from $PLANS_FILE. \
The pricing gate cannot verify anything, so this is a failure, not a pass. \
Expected a line like 'includedScans: 1000,' inside the FREE block."
fi

if ! is_positive_integer "$FREE_LIMIT_DOCS"; then
  fail "could not extract the free scan allowance from $PRICING_FILE. \
The pricing gate cannot verify anything, so this is a failure, not a pass. \
Expected a feature line like '1,000 scans per month' inside the Free plan block."
fi

if is_positive_integer "$FREE_LIMIT_API" && is_positive_integer "$FREE_LIMIT_DOCS"; then
  if [ "$FREE_LIMIT_API" -ne "$FREE_LIMIT_DOCS" ]; then
    fail "free plan scan limit mismatch. \
The API enforces $FREE_LIMIT_API scans per month ($PLANS_FILE), \
but $PRICING_FILE advertises $FREE_LIMIT_DOCS. \
Publishing a limit we do not honour is a false pricing claim. \
Fix whichever one is wrong, then update the changelog."
  fi
fi

# ---------------------------------------------------------------------------
# 4. The same free plan number appears in prose on the homepage. That is where
#    the 5,000 vs 1,000 claim shipped, so it is checked too.
# ---------------------------------------------------------------------------
HOME_FILE="apps/marketing/src/app/page.tsx"
if [ -f "$HOME_FILE" ]; then
  HOME_LIMIT_RAW=$(
    grep -m1 -oE 'free plan covers [0-9][0-9_,]*' "$HOME_FILE" |
      grep -oE '[0-9][0-9_,]*' |
      head -1 || true
  )
  HOME_LIMIT=$(normalize_number "${HOME_LIMIT_RAW:-}")
  echo "Home free limit: ${HOME_LIMIT:-<not found>}"

  if ! is_positive_integer "$HOME_LIMIT"; then
    fail "could not extract the free scan allowance from $HOME_FILE. \
Expected prose like 'The free plan covers 1,000 scans a month'."
  elif is_positive_integer "$FREE_LIMIT_API" && [ "$HOME_LIMIT" -ne "$FREE_LIMIT_API" ]; then
    fail "homepage advertises $HOME_LIMIT free scans but the API enforces $FREE_LIMIT_API ($PLANS_FILE)."
  fi
else
  fail "expected path does not exist: $HOME_FILE (this check cannot run)"
fi

if [ "$FAIL" -eq 1 ]; then
  exit 1
fi

echo "Docs check passed."
