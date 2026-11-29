#!/bin/bash
# Runs IntelliJ on every chunk-*.txt in ORACLE_DIR that has no out-chunk-*.json yet.
#   ORACLE_DIR=<folder> JAVA_HOME=<JDK 21> [GRADLE=gradle] [IDE=<IntelliJ folder>] bash run-chunks.sh
set -u
cd "$(dirname "$0")"
GRADLE="${GRADLE:-gradle}"
IDE_ARG=()
[ -n "${IDE:-}" ] && IDE_ARG=(-Pide="$IDE")
for f in "$ORACLE_DIR"/chunk-*.txt; do
  name="$(basename "${f%.txt}")"
  out="$ORACLE_DIR/out-$name.json"
  [ -f "$out" ] && continue
  start=$(date +%s)
  "$GRADLE" test --no-daemon -q -Pcases="$f" -Pout="$out" -Pjdk="$JAVA_HOME" "${IDE_ARG[@]}" > "$ORACLE_DIR/log-$name.txt" 2>&1
  echo "$name exit=$? $(( $(date +%s) - start ))s $([ -f "$out" ] && echo ok || echo missing)"
done
