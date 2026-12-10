#!/usr/bin/env bash
# Blue/green deploy of the Investment Studio to the EC2 (via ~/sshaws.sh). The live site never stops.
#   bash deploy/ec2-deploy.sh            deploy committed main to the idle slot, health-check, switch nginx
#   bash deploy/ec2-deploy.sh rollback   switch nginx back to the previous slot (still running)
#   bash deploy/ec2-deploy.sh status     show which slot is live
set -euo pipefail
cd "$(dirname "$0")/.."
MODE=${1:-deploy}
SSH=${SSH_HELPER:-$HOME/sshaws.sh}
if [ "$MODE" = deploy ]; then
  git bundle create /tmp/aitrade.bundle main
  "$SSH" 'cat > /tmp/aitrade.bundle' < /tmp/aitrade.bundle
fi
{ echo "MODE=$MODE"; cat deploy/ec2-remote.sh; } | "$SSH" bash -s
if [ "$MODE" != status ]; then
  for u in https://aitrade.100-31-100-157.sslip.io/healthz https://aitrade.100-31-100-157.sslip.io/studio; do
    curl -s -o /dev/null -m 10 -w "public %{http_code} $u\n" "$u" || true; done
fi
