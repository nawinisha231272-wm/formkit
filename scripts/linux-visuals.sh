#!/bin/sh
# Reproduce CI visuals without sharing macOS node_modules or build outputs with Linux.
set -eu
cd "$(dirname "$0")/.."
repository_root="$PWD"
container_image=$(python3 -c 'import json; print(json.load(open("scripts/playwright-container.json"))["image"])')
mkdir -p tests/e2e/__screenshots__/linux-x64 visual-results
# Record requires an empty selected suite. Explicit review updates only the owner-requested screens.
visual_mode=${1:-check}
visual_suite=${2:-themes}
case "$visual_mode" in record|check|review) ;; *) echo "Usage: sh scripts/linux-visuals.sh [record|check|review]" >&2; exit 2;; esac
visual_review=false
if [ "$visual_mode" = review ]; then
  if [ "$visual_suite" != owner-review ] && [ "$visual_suite" != m09b-plus ] && [ "$visual_suite" != owner-followup ]; then echo "review requires owner-review, m09b-plus or owner-followup" >&2; exit 2; fi
  visual_review=true
  visual_mode=record
fi
visual_snapshot_pattern="*.png"
case "$visual_suite" in
  owner-followup) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64 ;;
  m09b-plus) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64 ;;
  owner-review) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64 ;;
  material-additions) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64 ;;
  workbench) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/builder-visual.spec.ts ;;
  material) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/themes.spec.ts ; visual_snapshot_pattern="material-*.png" ;;
  themes) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64 ;;
  author) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/authoring.spec.ts ;;
  boolean) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/nullable-boolean.spec.ts ;;
  m09) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/tabs.spec.ts ;;
  builder) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/builder-hosts.spec.ts ;;
  logic) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/builder-logic-visual.spec.ts ;;
  tabs) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/tabs.spec.ts ;;
  sdk) visual_snapshot_dir=tests/e2e/__screenshots__/linux-x64/sdk-extensions.spec.ts ;;
  *) echo "Usage: sh scripts/linux-visuals.sh [record|check|review] [owner-followup|owner-review|themes|material|material-additions|workbench|sdk|author|boolean|tabs|builder|logic|m09]" >&2; exit 2;;
esac
mkdir -p "$visual_snapshot_dir"
if [ "$visual_review" = true ]; then
  echo "Owner-authorized affected-screen update: $visual_suite; screenshot approval pending."
elif [ "$visual_mode" = record ] && [ "$visual_suite" = material-additions ]; then
  for material_suite in tabs.spec.ts sdk-extensions.spec.ts builder-hosts.spec.ts; do
    material_dir="tests/e2e/__screenshots__/linux-x64/$material_suite"
    if [ -d "$material_dir" ] && [ -n "$(find "$material_dir" -name '*material*.png' -print -quit)" ]; then
      echo "Refusing to overwrite existing Material additions. Use check; baseline replacement requires review." >&2
      exit 2
    fi
  done
elif [ "$visual_mode" = record ] && [ -n "$(find "$visual_snapshot_dir" -name "$visual_snapshot_pattern" -print -quit)" ]; then
  echo "Refusing to overwrite existing Linux PNGs. Use check; baseline replacement requires review." >&2
  exit 2
fi
if [ "$visual_mode" = record ] && [ "$visual_suite" = m09 ] && [ -n "$(find tests/e2e/__screenshots__/linux-x64/builder-hosts.spec.ts -name '*.png' -print -quit 2>/dev/null)" ]; then
  echo "Refusing to overwrite existing builder PNGs. Use check." >&2
  exit 2
fi
# Source is read-only. Container dependencies/builds live only in its disposable filesystem.
docker_cleanup=--rm
if [ "$visual_suite" = owner-followup ]; then docker_cleanup=; fi
# Preserve a failed owner-followup container for a cached diagnostic continuation.
docker run $docker_cleanup --init --ipc=host --platform linux/amd64 \
  --name ourform-linux-visuals \
  --mount "type=bind,source=$repository_root,target=/source,readonly" \
  --mount "type=bind,source=$repository_root/tests/e2e/__screenshots__/linux-x64,target=/visual-output" \
  --mount "type=bind,source=$repository_root/visual-results,target=/results" \
  --env CI=true --env PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 --env "OURFORM_VISUAL_MODE=$visual_mode" \
  --env "OURFORM_VISUAL_SUITE=$visual_suite" \
  "$container_image" /bin/bash -c '
set -euo pipefail
mkdir -p /work/ourform
cd /source
tar --exclude="./.git" --exclude="node_modules" --exclude="dist" --exclude=".turbo" --exclude="coverage" --exclude="./test-results" --exclude="./playwright-report" --exclude="./benchmark-results" --exclude="./visual-results" -cf - . | tar -C /work/ourform -xf -
cd /work/ourform
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm install --frozen-lockfile
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm build
# These targeted tests use only the playground. Keep all browser projects/assertions/deadlines;
# avoid starting unrelated example servers in every emulated recording/comparison batch.
if [ "$OURFORM_VISUAL_SUITE" = owner-followup ]; then
  npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec node scripts/builder-size-gate.mjs > /results/owner-consumer-size.json
  cp playwright.config.ts playwright.full.config.ts
  cat > playwright.config.ts <<"CONFIG"
import all from "./playwright.full.config";
export default { ...all, webServer: all.webServer.filter((server) => server.url === "http://127.0.0.1:4173") };
CONFIG
fi
if [ "$OURFORM_VISUAL_SUITE" = logic ]; then
  cp playwright.config.ts playwright.full.config.ts
  cat > playwright.config.ts <<"CONFIG"
import all from "./playwright.full.config";
export default { ...all, webServer: all.webServer.filter((server) => server.url === "http://127.0.0.1:4173") };
CONFIG
fi
visual_filter="conformance states and visual snapshot|read-only prevents text, checkbox and Rating edits|Bootstrap preset works with the real Bootstrap 5 stylesheet installed|Bootstrap 4 .* with real framework CSS"
visual_file=tests/e2e/themes.spec.ts
if [ "$OURFORM_VISUAL_SUITE" = workbench ]; then visual_file=tests/e2e/builder-visual.spec.ts; visual_filter="approved screen"; fi
if [ "$OURFORM_VISUAL_SUITE" = material ]; then visual_filter="material .*conformance states|material: read-only"; fi
if [ "$OURFORM_VISUAL_SUITE" = sdk ]; then visual_file=tests/e2e/sdk-extensions.spec.ts; visual_filter="SDK composites/presets"; fi
if [ "$OURFORM_VISUAL_SUITE" = author ]; then visual_file=tests/e2e/authoring.spec.ts; visual_filter="authoring:"; fi
if [ "$OURFORM_VISUAL_SUITE" = boolean ]; then visual_file=tests/e2e/nullable-boolean.spec.ts; visual_filter="nullable boolean:"; fi
if [ "$OURFORM_VISUAL_SUITE" = tabs ]; then visual_file=tests/e2e/tabs.spec.ts; visual_filter="visual conformance"; fi
if [ "$OURFORM_VISUAL_SUITE" = builder ]; then visual_file=tests/e2e/builder-hosts.spec.ts; visual_filter="visual conformance"; fi
# Snapshot suites record Chromium images. Owner review also preserves Linux WebKit regressions;
# full pnpm verify retains every functional/axe case in all three browsers.
run_visual() {
  local snapshot_args=()
  if [ "$1" = record ]; then snapshot_args=(--update-snapshots=all); fi
  if [ "$OURFORM_VISUAL_SUITE" = owner-followup ]; then
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-authoring-visual.spec.ts tests/e2e/builder-review-menus.spec.ts --project=chromium --workers=1 --max-failures=1 "${snapshot_args[@]}" || return $?
    if [ "${#snapshot_args[@]}" -gt 0 ]; then cp -R tests/e2e/__screenshots__/linux-x64/. /visual-output/; return 0; fi
    # Existing builder images compare without replacement; only changed authoring/menu images record.
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-visual.spec.ts tests/e2e/builder-review-visual.spec.ts tests/e2e/builder-round4.spec.ts --project=chromium --workers=1 --max-failures=1 || return $?
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-review-menus.spec.ts --project=firefox --project=webkit --workers=1 --max-failures=1 || return $?
  elif [ "$OURFORM_VISUAL_SUITE" = logic ]; then
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-logic-visual.spec.ts --project=chromium --workers=1 --max-failures=1 "${snapshot_args[@]}" || return $?
  elif [ "$OURFORM_VISUAL_SUITE" = m09b-plus ]; then
    # Bound emulated browser/server lifetimes without changing any test or deadline.
    # Preserve completed recording batches even if a later batch fails; approval stays pending.
    capture_m09_batch() {
      npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test "$@" --workers=1 --max-failures=1 "${snapshot_args[@]}" || return $?
      if [ "${#snapshot_args[@]}" -gt 0 ]; then cp -R tests/e2e/__screenshots__/linux-x64/. /visual-output/; fi
    }
    capture_m09_batch tests/e2e/builder-authoring-visual.spec.ts tests/e2e/builder-visual.spec.ts tests/e2e/builder-review-visual.spec.ts tests/e2e/builder-round4.spec.ts --project=chromium || return $?
    for visual_project in chromium firefox webkit; do
      capture_m09_batch tests/e2e/builder-hosts.spec.ts --project="$visual_project" --grep "visual conformance" || return $?
      capture_m09_batch tests/e2e/tabs.spec.ts tests/e2e/sdk-extensions.spec.ts tests/e2e/authoring.spec.ts tests/e2e/nullable-boolean.spec.ts --project="$visual_project" --grep "visual conformance|SDK composites/presets|authoring:|nullable boolean:" || return $?
      capture_m09_batch tests/e2e/themes.spec.ts --project="$visual_project" --grep "conformance states and visual snapshot|Bootstrap preset works|Bootstrap 4 .* with real|read-only prevents" || return $?
    done
  elif [ "$OURFORM_VISUAL_SUITE" = owner-review ]; then
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-visual.spec.ts tests/e2e/builder-review-visual.spec.ts tests/e2e/builder-round4.spec.ts --project=chromium --workers=1 --max-failures=1 "${snapshot_args[@]}" || return $?
    # Preserve the old first-attempt CI failure as a Linux WebKit regression, including clipped scroll geometry.
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-round4.spec.ts tests/e2e/builder-round5.spec.ts --project=webkit --workers=1 --max-failures=1 || return $?
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/themes.spec.ts --workers=1 --max-failures=1 --grep "material: read-only prevents" "${snapshot_args[@]}"
  elif [ "$OURFORM_VISUAL_SUITE" = m09 ]; then
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/tabs.spec.ts --workers=1 --max-failures=1 --grep "visual conformance" "${snapshot_args[@]}" || return $?
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-hosts.spec.ts --project=chromium --workers=1 --max-failures=1 --grep "visual conformance" "${snapshot_args[@]}"
  elif [ "$OURFORM_VISUAL_SUITE" = material-additions ]; then
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/tabs.spec.ts --workers=1 --max-failures=1 --grep "Tabs material: visual conformance" "${snapshot_args[@]}" || return $?
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/sdk-extensions.spec.ts --workers=1 --max-failures=1 --grep "SDK composites/presets: material conformance" "${snapshot_args[@]}" || return $?
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test tests/e2e/builder-hosts.spec.ts --project=chromium --workers=1 --max-failures=1 --grep "builder material: visual conformance" "${snapshot_args[@]}"
  else
    local project_args=()
    if [ "$OURFORM_VISUAL_SUITE" = builder ] || [ "$OURFORM_VISUAL_SUITE" = workbench ]; then project_args=(--project=chromium); fi
    npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright test "$visual_file" --workers=1 --max-failures=1 --grep "$visual_filter" "${project_args[@]}" "${snapshot_args[@]}"
  fi
}
: > /results/generation.log
: > /results/themes.log
set +e
if [ "$OURFORM_VISUAL_MODE" = record ]; then
  run_visual record > /results/generation.log 2>&1
  result=$?
  cat /results/generation.log
else result=0
fi
if [ "$result" -eq 0 ]; then
  run_visual check > /results/themes.log 2>&1
  result=$?
fi
set -e
cat /results/themes.log
cp -R test-results /results/ 2>/dev/null || true
if [ "$result" -eq 0 ]; then cp -R tests/e2e/__screenshots__/linux-x64/. /visual-output/; fi
exit "$result"
'

if [ "$visual_suite" = owner-followup ]; then docker rm ourform-linux-visuals > /dev/null; fi
