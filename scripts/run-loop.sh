#!/usr/bin/env bash
# PLAN.md 6장의 태스크를 하나씩 새 세션에서 처리한다. 진전이 없으면 멈춘다.
# 사용: bash scripts/run-loop.sh [최대 태스크 수, 기본 1]
set -euo pipefail
cd "$(dirname "$0")/.."

max=${1:-1}
for ((i = 1; i <= max; i++)); do
  if [ -f BLOCKED.md ]; then echo "BLOCKED.md가 있어 멈춥니다."; exit 1; fi
  if [ "$(git branch --show-current)" != develop ] || [ -n "$(git status --porcelain)" ]; then
    echo "develop 브랜치의 깨끗한 작업 트리에서 실행하세요." >&2
    exit 1
  fi
  if ! grep -q '^- \[ \] \*\*T' PLAN.md; then echo "남은 태스크가 없습니다."; exit 0; fi
  before=$(git rev-parse HEAD)
  claude -p "CLAUDE.md 루프 규칙대로 다음 태스크 1개를 처리해" \
    --model sonnet --permission-mode acceptEdits --max-budget-usd 5
  if [ "$(git rev-parse HEAD)" = "$before" ]; then echo "새 커밋이 없어 멈춥니다."; exit 1; fi
done
