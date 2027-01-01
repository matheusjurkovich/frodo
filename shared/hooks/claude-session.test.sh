#!/bin/sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
HOOK="$HERE/claude-session.sh"
TMP="$(mktemp -d)"
FAILURES=0
SLEEPER=""
cleanup() {
    [ -n "$SLEEPER" ] && kill "$SLEEPER" 2> /dev/null
    rm -rf "$TMP"
}
trap cleanup EXIT

check() {
    if [ "$2" = "$3" ]; then
        printf 'ok   %s\n' "$1"
    else
        printf 'FAIL %s\n  expected: %s\n  got:      %s\n' "$1" "$2" "$3"
        FAILURES=$((FAILURES + 1))
    fi
}

event() {
    printf '{"session_id":"%s","hook_event_name":"%s","tool_name":"Bash"}' "$1" "$2"
}

run_hook() {
    env -u CLAUDE_PID -u CLAUDE_CODE_ENTRYPOINT FRODO_RUNTIME_DIR="$TMP/run dir" FRODO_TERMINAL_WAIT_SECONDS="${WAIT:-5}" sh "$HOOK" "$@"
}

event abc-123 SessionStart | run_hook
check "grava o estado da sessao" "1" "$(grep -c '"hook_event_name":"SessionStart"' "$TMP/run dir/sessions/abc-123.json")"
check "pid nulo sem CLAUDE_PID" "1" "$(grep -c '^{"pid":null,' "$TMP/run dir/sessions/abc-123.json")"

check "provedor padrao e claude" "1" "$(grep -c '"provider":"claude"' "$TMP/run dir/sessions/abc-123.json")"

event cdx-1 SessionStart | run_hook codex
check "grava o provedor codex" "1" "$(grep -c '"provider":"codex"' "$TMP/run dir/sessions/cdx-1.json")"
check "pid do agente vem da arvore de processos" "0" "$(grep -c '^{"pid":null,' "$TMP/run dir/sessions/cdx-1.json")"

event gmn-1 BeforeAgent | run_hook gemini
check "grava o provedor gemini" "1" "$(grep -c '"provider":"gemini"' "$TMP/run dir/sessions/gmn-1.json")"

event def-456 SessionStart | env CLAUDE_PID=4242 FRODO_RUNTIME_DIR="$TMP/run dir" sh "$HOOK"
check "grava o pid do claude" "1" "$(grep -c '^{"pid":4242,' "$TMP/run dir/sessions/def-456.json")"

output="$(event abc-123 PermissionRequest | run_hook)"
check "sem alive nao espera nem responde" "" "$output"
check "sem alive nao cria pedido" "0" "$(ls "$TMP/run dir/pending" 2> /dev/null | wc -l | tr -d ' ')"

sleep 60 &
SLEEPER=$!
printf '%s sleep\n' "$SLEEPER" > "$TMP/run dir/alive"

wait_for_pending() {
    tries=0
    while [ "$tries" -lt 40 ]; do
        found="$(ls "$TMP/run dir/pending"/*.json 2> /dev/null | head -n 1)"
        [ -n "$found" ] && { printf '%s' "$found"; return 0; }
        sleep 0.1
        tries=$((tries + 1))
    done
    return 1
}

answer_with() {
    rm -rf "$TMP/run dir/pending" "$TMP/run dir/decisions"
    event abc-123 PermissionRequest | run_hook > "$TMP/out" &
    hook_pid=$!
    pending_file="$(wait_for_pending)" || { check "$1: pedido apareceu" "sim" "nao"; return; }
    name="$(basename "$pending_file")"
    grep -c '"input":{' "$pending_file" > "$TMP/entrada"
    printf '%s' "$2" > "$TMP/run dir/decisions/$name"
    wait "$hook_pid"
    cat "$TMP/out"
}

check "allow devolve a decisao" \
    '{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"allow"}}}' \
    "$(answer_with allow '{"behavior":"allow"}')"
check "pedido guarda a entrada do hook" "1" "$(cat "$TMP/entrada")"
check "deny devolve a decisao com mensagem" \
    '{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"Denied from the Frodo island."}}}' \
    "$(answer_with deny '{"behavior":"deny"}')"
check "pedido some depois da resposta" "0" "$(ls "$TMP/run dir/pending" 2> /dev/null | wc -l | tr -d ' ')"

rm -rf "$TMP/run dir/pending" "$TMP/run dir/decisions"
start=$(date +%s)
output="$(event abc-123 PermissionRequest | WAIT=1 run_hook)"
check "sem decisao o timeout sai sem resposta" "" "$output"
check "timeout respeita o tempo configurado" "1" "$([ $(($(date +%s) - start)) -lt 4 ] && echo 1 || echo 0)"
check "timeout nao deixa pedido" "0" "$(ls "$TMP/run dir/pending" 2> /dev/null | wc -l | tr -d ' ')"

event abc-123 PermissionRequest | run_hook > "$TMP/out" &
hook_pid=$!
wait_for_pending > /dev/null
sleep 1.1
event abc-123 PostToolUse > "$TMP/run dir/sessions/abc-123.json"
wait "$hook_pid"
check "resposta no terminal encerra sem saida" "" "$(cat "$TMP/out")"
check "resposta no terminal nao deixa pedido" "0" "$(ls "$TMP/run dir/pending" 2> /dev/null | wc -l | tr -d ' ')"

event abc-123 PermissionRequest | run_hook > "$TMP/out" &
hook_pid=$!
pending_file="$(wait_for_pending)"
rm -f "$pending_file"
wait "$hook_pid"
check "pedido removido encerra sem saida" "" "$(cat "$TMP/out")"

printf '{}' | run_hook
check "json sem session_id nao grava nada" "0" "$(ls "$TMP/run dir/sessions" | grep -c '^\.json$')"

printf '%s gnome-shell\n' "$SLEEPER" > "$TMP/run dir/alive"
start=$(date +%s)
output="$(event abc-123 PermissionRequest | run_hook)"
check "alive no formato do linux com outro processo nao espera" "" "$output"
check "alive no formato do linux sai na hora" "1" "$([ $(($(date +%s) - start)) -lt 3 ] && echo 1 || echo 0)"

printf '%s wrongname\n' "$SLEEPER" > "$TMP/run dir/alive"
start=$(date +%s)
output="$(event abc-123 PermissionRequest | run_hook)"
check "nome de processo diferente nao espera" "" "$output"
check "nome de processo diferente sai na hora" "1" "$([ $(($(date +%s) - start)) -lt 3 ] && echo 1 || echo 0)"

kill "$SLEEPER" 2> /dev/null
wait "$SLEEPER" 2> /dev/null
printf '%s sleep\n' "$SLEEPER" > "$TMP/run dir/alive"
start=$(date +%s)
output="$(event abc-123 PermissionRequest | run_hook)"
check "pid morto nao espera" "" "$output"
check "pid morto sai na hora" "1" "$([ $(($(date +%s) - start)) -lt 3 ] && echo 1 || echo 0)"
SLEEPER=""

printf '99999999\n' > "$TMP/run dir/alive"
output="$(event abc-123 PermissionRequest | run_hook)"
check "alive so com pid inexistente nao espera" "" "$output"

[ "$FAILURES" = 0 ]
