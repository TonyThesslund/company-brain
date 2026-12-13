
#!/usr/bin/env bash
set -Eeuo pipefail

REPO="/opt/company-brain"
SOURCE="$REPO/deploy/nginx/company-brain.conf"
DEST="/etc/nginx/sites-available/company-brain"
SERVICE="nginx"
STATE_DIR="/var/lib/company-brain"
STATE_FILE="$STATE_DIR/nginx-deployed-commit"
BACKUP_DIR="/var/backups/company-brain/nginx"
HEALTH_URL="http://127.0.0.1/api/health"

PREVIOUS=""
BACKUP=""
HAD_CONFIG=0
CHECKOUT_CHANGED=0
CONFIG_CHANGED=0

log() {
    echo "[$(date --iso-8601=seconds)] $*"
    logger -t company-brain-nginx-deploy -- "$*" || true
}

fail() {
    log "ERROR: $*"
    exit 1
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

restore_config() {
    if [[ "$HAD_CONFIG" -eq 1 ]]; then
        cp -a "$BACKUP" "$DEST"
    else
        rm -f "$DEST"
    fi
}

rollback_on_exit() {
    local exit_code=$?
    trap - EXIT

    if [[ "$exit_code" -ne 0 ]]; then
        set +e

        log "Deployment failed. Starting rollback."

        if [[ "$CONFIG_CHANGED" -eq 1 ]]; then
            restore_config

            if nginx -t; then
                systemctl reload "$SERVICE"
            else
                log "CRITICAL: Restored Nginx configuration is invalid."
            fi
        fi

        if [[ "$CHECKOUT_CHANGED" -eq 1 && -n "$PREVIOUS" ]]; then
            git -C "$REPO" checkout --detach "$PREVIOUS"
        fi

        log "Rollback handling finished."
    fi

    exit "$exit_code"
}

[[ $EUID -eq 0 ]] || fail "Run this script as root."
[[ $# -eq 1 ]] || fail "Usage: deploy.sh COMMIT_SHA"

TARGET="$1"

[[ "$TARGET" =~ ^[0-9a-fA-F]{40}$ ]] || fail "Invalid commit SHA."
[[ -d "$REPO/.git" ]] || fail "Repository not found."

mkdir -p "$STATE_DIR" "$BACKUP_DIR"
chmod 755 "$STATE_DIR" "$BACKUP_DIR"

STATUS="$(git -C "$REPO" status --porcelain)"
[[ -z "$STATUS" ]] || fail "Repository has local changes: $STATUS"

if [[ -f "$STATE_FILE" ]]; then
    PREVIOUS="$(cat "$STATE_FILE")"
else
    PREVIOUS="$(git -C "$REPO" rev-parse HEAD)"
fi

[[ "$PREVIOUS" =~ ^[0-9a-fA-F]{40}$ ]] \
    || fail "Previous deployment commit is invalid."

git -C "$REPO" fetch --prune origin main

git -C "$REPO" cat-file -e "$TARGET^{commit}" 2>/dev/null \
    || fail "Target commit is not available."

git -C "$REPO" cat-file -e "$PREVIOUS^{commit}" 2>/dev/null \
    || fail "Previous commit is not available."

if [[ -f "$DEST" ]]; then
    BACKUP="$BACKUP_DIR/company-brain-$(date +%Y%m%d-%H%M%S).conf"
    cp -a "$DEST" "$BACKUP"
    HAD_CONFIG=1
fi

trap rollback_on_exit EXIT

CHECKOUT_CHANGED=1

git -C "$REPO" checkout --detach "$TARGET"

[[ -f "$SOURCE" ]] || fail "Nginx configuration not found: $SOURCE"

log "Installing Nginx configuration."

CONFIG_CHANGED=1
install -m 644 "$SOURCE" "$DEST"

log "Testing Nginx configuration."

nginx -t

log "Reloading Nginx."

systemctl reload "$SERVICE"

log "Checking API through Nginx."

health_check || fail "Nginx health check failed."

printf '%s\n' "$TARGET" > "$STATE_FILE"
chmod 644 "$STATE_FILE"

CHECKOUT_CHANGED=0
CONFIG_CHANGED=0

log "Nginx deployment successful: $TARGET"
