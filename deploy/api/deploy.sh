
#!/usr/bin/env bash
set -Eeuo pipefail

REPO="/opt/company-brain"
APP_DIR="$REPO/api"
VENV="$APP_DIR/.venv"
SERVICE="company-brain-api"
HEALTH_URL="http://10.0.3.129:8000/api/health"
STATE_DIR="/var/lib/company-brain"
STATE_FILE="$STATE_DIR/api-deployed-commit"
MIGRATION_LIST="$REPO/deploy/api/applied-migrations.txt"
APP_USER="company-brain"

PREVIOUS=""
ROLLBACK_NEEDED=0

log() {
    echo "[$(date --iso-8601=seconds)] $*"
    logger -t company-brain-api-deploy -- "$*" || true
}

fail() {
    log "ERROR: $*"
    exit 1
}

git_as_app() {
    runuser -u "$APP_USER" -- git -C "$REPO" "$@"
}

pip_as_app() {
    runuser -u "$APP_USER" -- "$VENV/bin/pip" "$@"
}

health_check() {
    local attempt

    for attempt in $(seq 1 15); do
        if curl --fail --silent --max-time 5 "$HEALTH_URL" \
            | grep -q '"status":"ok"'; then
            return 0
        fi
        sleep 2
    done

    return 1
}

rollback_on_exit() {
    local exit_code=$?
    trap - EXIT

    if [[ "$exit_code" -ne 0 && "$ROLLBACK_NEEDED" -eq 1 ]]; then
        set +e
        log "Deployment failed. Rolling back to $PREVIOUS"

        if git_as_app checkout --detach "$PREVIOUS"; then
            pip_as_app install "$APP_DIR"
            rm -rf "$APP_DIR/build" "$APP_DIR/dist"
            systemctl restart "$SERVICE"

            if health_check; then
                log "Rollback successful."
            else
                log "CRITICAL: Rollback health check failed."
            fi
        else
            log "CRITICAL: Could not restore previous commit."
        fi
    fi

    exit "$exit_code"
}

[[ $EUID -eq 0 ]] || fail "Run this script as root."
[[ $# -eq 1 ]] || fail "Usage: deploy.sh COMMIT_SHA"

TARGET="$1"

[[ "$TARGET" =~ ^[0-9a-fA-F]{40}$ ]] || fail "Invalid commit SHA."
[[ -d "$REPO/.git" ]] || fail "Repository not found."
[[ -x "$VENV/bin/pip" ]] || fail "Python virtual environment not found."
[[ -f "$MIGRATION_LIST" ]] || fail "Migration baseline file missing."
[[ -d "$APP_DIR/migrations" ]] || fail "Migrations directory missing."

mkdir -p "$STATE_DIR"
chown root:root "$STATE_DIR"
chmod 755 "$STATE_DIR"

STATUS="$(git_as_app status --porcelain)"
[[ -z "$STATUS" ]] || fail "Repository has local changes: $STATUS"

if [[ -f "$STATE_FILE" ]]; then
    PREVIOUS="$(cat "$STATE_FILE")"
else
    PREVIOUS="$(git_as_app rev-parse HEAD)"
fi

[[ "$PREVIOUS" =~ ^[0-9a-fA-F]{40}$ ]] \
    || fail "Previous deployment commit is invalid."

git_as_app fetch --prune origin main

git_as_app cat-file -e "$TARGET^{commit}" 2>/dev/null \
    || fail "Target commit is not available."

git_as_app cat-file -e "$PREVIOUS^{commit}" 2>/dev/null \
    || fail "Previous commit is not available."

trap rollback_on_exit EXIT

ROLLBACK_NEEDED=1

log "Checking required database migrations."

while IFS= read -r migration || [[ -n "$migration" ]]; do
    [[ -z "$migration" ]] && continue
    [[ "$migration" =~ ^[[:space:]]*# ]] && continue

    [[ "$migration" =~ ^[0-9]{3,}_.*\.sql$ ]] \
        || fail "Invalid migration baseline entry: $migration"
done < "$MIGRATION_LIST"

git_as_app checkout --detach "$TARGET"

while IFS= read -r -d '' migration_file; do
    migration="$(basename "$migration_file")"

    grep -Fxq "$migration" "$MIGRATION_LIST" \
        || fail "Migration not recorded as applied: $migration"
done < <(
    find "$APP_DIR/migrations" -maxdepth 1 -type f \
        -regextype posix-extended \
        -regex '.*/[0-9]{3,}_.*\.sql' -print0 | sort -z
)

log "Installing API dependencies."

pip_as_app install "$APP_DIR"

rm -rf "$APP_DIR/build" "$APP_DIR/dist"

log "Restarting API."

systemctl restart "$SERVICE"
systemctl is-active --quiet "$SERVICE"

log "Checking API health."

health_check || fail "API health check failed."

printf '%s\n' "$TARGET" > "$STATE_FILE"
chmod 644 "$STATE_FILE"

ROLLBACK_NEEDED=0

log "Deployment successful: $TARGET"
