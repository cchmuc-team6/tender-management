#!/usr/bin/env bash
# Run before every push to a public remote: fails if secrets, env files, call logs or browser profiles
# are tracked now or anywhere in the history.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
fail=0

forbidden='^protokoll/|(^|/)(\.env($|\.)|chrome-mcp-profile|\.playwright-mcp/|Login Data|Cookies$|Local State$|.*\.pem$)'
allowed='(^|/)\.env\.example$'

tracked=$(git ls-files | grep -E "$forbidden" | grep -Ev "$allowed")
if [ -n "$tracked" ]; then
  echo "FORBIDDEN FILES TRACKED:"; echo "$tracked"; fail=1
fi

history=$(git log --all --name-only --pretty=format: | sort -u | grep -E "$forbidden" | grep -Ev "$allowed")
if [ -n "$history" ]; then
  echo "FORBIDDEN FILES IN HISTORY (rewrite with git filter-repo before pushing):"; echo "$history"; fail=1
fi

secrets='sk-ant-[A-Za-z0-9_-]{10,}|FlyV1 [A-Za-z0-9]|fo1_[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
for rev in $(git rev-list --all); do
  hits=$(git grep -IEl "$secrets" "$rev" 2>/dev/null)
  if [ -n "$hits" ]; then
    echo "POSSIBLE SECRET in commit ${rev:0:8}:"; echo "$hits"; fail=1
  fi
done

if [ "$fail" -eq 0 ]; then echo "OK: no secrets, env files, call logs or browser profiles in the repo or its history."; fi
exit "$fail"
