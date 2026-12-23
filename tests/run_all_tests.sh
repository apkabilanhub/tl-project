
#!/usr/bin/env bash
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG="/dev/null"
: > "$LOG"

export MYSQL_PWD="${MYSQL_PASSWORD:-}"
MYSQL_CMD=(mysql --protocol=tcp -h "${MYSQL_HOST:-127.0.0.1}" -P "${MYSQL_PORT:-3306}" -u "${MYSQL_USER:-root}")

echo "Job Portal Database Test Suite"
echo "Started: $(date)"
echo "Started: $(date)" >> "$LOG"

failures=0

run_step() {
    local name="$1"
    local file="$2"
    local start
    start=$(date +%s)
    if "${MYSQL_CMD[@]}" -vvv < "$file" >> "$LOG" 2>&1; then
        echo "[PASS] $name"
        printf "[PASS] %s (%ss)\n" "$name" "$(( $(date +%s) - start ))" >> "$LOG"
    else
        echo "[FAIL] $name"
        printf "[FAIL] %s (%ss)\n" "$name" "$(( $(date +%s) - start ))" >> "$LOG"
        failures=$((failures + 1))
    fi
}

"${MYSQL_CMD[@]}" -e "DROP DATABASE IF EXISTS job_portal;" >> "$LOG" 2>&1 || failures=$((failures + 1))
run_step "01 Clean database" "$ROOT/sql/01_schema.sql"
run_step "02 Seed demonstration data" "$ROOT/sql/02_seed.sql"

for test_file in "$ROOT"/tests/[0-9][0-9]_*.sql; do
    case "$test_file" in
        */14_negative_tests.sql|*/15_performance_tests.sql) continue ;;
    esac
    name="$(basename "$test_file" .sql)"
    run_step "$name" "$test_file"
done

run_step "14 Negative tests" "$ROOT/tests/14_negative_tests.sql"
run_step "15 Performance tests" "$ROOT/tests/15_performance_tests.sql"

echo "Finished: $(date)"
echo "Finished: $(date)" >> "$LOG"
echo "Failures: $failures"
echo "Failures: $failures" >> "$LOG"

exit "$failures"
