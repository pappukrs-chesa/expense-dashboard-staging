#!/bin/bash
# Deploy script for expenses_dashboard
# Builds locally, pushes build files to 'deploy' branch, deploys on server via SSH
# Includes: backup before deploy, health check after, auto-rollback on failure
#
# Usage:
#   bash deploy.sh              # Build + deploy
#   bash deploy.sh --skip-build # Deploy existing dist (skip build)
#   bash deploy.sh --rollback   # Manually rollback to previous version

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

# ===== ACTION MENU =====
# If a flag is passed, use it directly. Otherwise show interactive menu.
ACTION="$1"
if [ -z "$ACTION" ]; then
  echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
  echo -e "${CYAN}║    ${YELLOW}Expenses Dashboard - Deploy Tool${CYAN}       ║${NC}"
  echo -e "${CYAN}╠══════════════════════════════════════════╣${NC}"
  echo -e "${CYAN}║                                          ║${NC}"
  echo -e "${CYAN}║  ${GREEN}1)${NC} Build + Deploy    ${CYAN}(full deploy)${NC}      ${CYAN}║${NC}"
  echo -e "${CYAN}║  ${GREEN}2)${NC} Skip Build + Deploy ${CYAN}(existing dist)${NC}  ${CYAN}║${NC}"
  echo -e "${CYAN}║  ${GREEN}3)${NC} Rollback          ${CYAN}(restore backup)${NC}   ${CYAN}║${NC}"
  echo -e "${CYAN}║                                          ║${NC}"
  echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"
  echo -e ""
  read -p "Choose [1/2/3] (default: 1): " MENU_CHOICE
  MENU_CHOICE=${MENU_CHOICE:-1}
  case "$MENU_CHOICE" in
    1) ACTION="--deploy" ;;
    2) ACTION="--skip-build" ;;
    3) ACTION="--rollback" ;;
    *) echo -e "${RED}Invalid choice.${NC}"; exit 1 ;;
  esac
fi

# Normalize: no flag or --deploy = normal deploy
[ "$ACTION" = "--deploy" ] && ACTION=""

# ===== CONFIG =====
SERVER_DIR="/var/www/html/finance"
BACKUP_DIR="/var/www/html/finance_backup"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ ! -f "$SCRIPT_DIR/deploy.config.sh" ]; then
  echo -e "${RED}deploy.config.sh not found!${NC}"
  echo -e ""
  echo -e "${YELLOW}Step 1:${NC} Create file: ${GREEN}$SCRIPT_DIR/deploy.config.sh${NC}"
  echo -e "  with this content:"
  echo -e '  SERVER_USER="ubuntu"'
  echo -e '  SERVER_IP="your.server.ip"'
  echo -e '  SSH_KEY="$HOME/.ssh/chesa-server.pem"'
  echo -e '  GITHUB_USER="your-github-username"'
  echo -e '  GITHUB_PAT="ghp_your_personal_access_token"'
  echo -e ""
  echo -e "${YELLOW}Step 2:${NC} Place your .pem file at: ${GREEN}~/.ssh/chesa-server.pem${NC}"
  echo -e "  (Get the .pem file from your AWS admin/manager)"
  echo -e ""
  echo -e "${YELLOW}Note:${NC} deploy.config.sh is gitignored — your secrets stay local"
  exit 1
fi
source "$SCRIPT_DIR/deploy.config.sh"
# ==================

# Server remote URL for git
REMOTE_URL=$(git remote get-url origin)
REPO_PATH=$(echo "$REMOTE_URL" | sed 's|https://github.com/||')
SERVER_REMOTE_URL="https://${GITHUB_USER}:${GITHUB_PAT}@github.com/${REPO_PATH}"

# ===== ROLLBACK MODE =====
if [ "$ACTION" = "--rollback" ]; then
  echo -e "${YELLOW}=== Expenses Dashboard Manual Rollback ===${NC}"
  echo -e "This will restore the previous version from backup.\n"

  ROLLBACK_CMD="
    if [ ! -d $BACKUP_DIR ] || [ -z \"\$(ls -A $BACKUP_DIR 2>/dev/null)\" ]; then
      echo 'ERROR: No backup found. Cannot rollback.';
      exit 1;
    fi;
    echo 'Restoring from backup...';
    cd $SERVER_DIR;
    shopt -s dotglob;
    for f in *; do
      [ \"\$f\" = '.htaccess' ] && continue;
      [ \"\$f\" = '.git' ] && continue;
      rm -rf \"\$f\";
    done;
    shopt -u dotglob;
    cp -a $BACKUP_DIR/* $SERVER_DIR/;
    echo 'Rollback complete!';
  "

  echo -e "${YELLOW}How do you want to rollback?${NC}"
  echo -e "  1) Auto  — SSH and rollback automatically"
  echo -e "  2) Manual — show command to copy-paste in MobaXterm"
  echo -e ""
  read -p "Choose [1/2]: " ROLLBACK_CHOICE

  if [ "$ROLLBACK_CHOICE" = "1" ]; then
    echo -e "\n${YELLOW}Rolling back on server via SSH...${NC}"
    ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" "$ROLLBACK_CMD"
    echo -e "\n${GREEN}=== Rollback complete! Previous version is live ===${NC}"
  else
    echo -e "\n${YELLOW}Run this on MobaXterm:${NC}"
    echo -e "${YELLOW}-------------------------------------------${NC}"
    echo -e "$ROLLBACK_CMD"
    echo -e "${YELLOW}-------------------------------------------${NC}"
  fi
  exit 0
fi

# ===== NORMAL DEPLOY =====
SKIP_BUILD=false
if [ "$ACTION" = "--skip-build" ]; then
  SKIP_BUILD=true
fi

CURRENT_BRANCH=$(git branch --show-current)
DEPLOY_BRANCH="deploy"

echo -e "${YELLOW}=== Expenses Dashboard Deploy ===${NC}"
echo -e "Current branch: ${GREEN}$CURRENT_BRANCH${NC}"

# Step 1: Build
if [ "$SKIP_BUILD" = true ]; then
  echo -e "\n${YELLOW}[1/4] Skipping build (--skip-build)${NC}"
  if [ ! -d "dist" ]; then
    echo -e "${RED}dist/ not found. Cannot skip build without existing dist.${NC}"
    exit 1
  fi
else
  echo -e "\n${YELLOW}[1/4] Building project...${NC}"
  npm run build
  if [ ! -d "dist" ]; then
    echo -e "${RED}Build failed — dist/ not created.${NC}"
    exit 1
  fi
fi
echo -e "${GREEN}dist/ ready${NC}"

# Step 2: Copy dist to temp folder and push from there
echo -e "\n${YELLOW}[2/4] Preparing deploy branch...${NC}"
TEMP_DIR=$(mktemp -d)
cp -r dist/* "$TEMP_DIR/"

cd "$TEMP_DIR"
git init -q
git checkout -b "$DEPLOY_BRANCH"
git add -A
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')
git commit -q -m "Deploy: $TIMESTAMP (from $CURRENT_BRANCH)"

# Step 2: Force push to remote
echo -e "\n${YELLOW}[3/4] Pushing to origin/deploy...${NC}"
git remote add origin "$REMOTE_URL"
git push origin "$DEPLOY_BRANCH" --force

# Cleanup
cd -
rm -rf "$TEMP_DIR"

echo -e "\n${GREEN}Push complete!${NC}"

# Step 3: Deploy on server with backup + health check + auto-rollback
echo -e ""
echo -e "${YELLOW}How do you want to deploy on server?${NC}"
echo -e "  1) Auto  — SSH and deploy automatically (needs .pem file)"
echo -e "  2) Manual — show command to copy-paste in MobaXterm"
echo -e ""
read -p "Choose [1/2]: " DEPLOY_CHOICE

DEPLOY_CMD="
  set -e;

  echo '--- Step 1: Backup current version ---';
  if [ -d $SERVER_DIR ] && [ -f $SERVER_DIR/index.html ]; then
    rm -rf $BACKUP_DIR;
    mkdir -p $BACKUP_DIR;
    cd $SERVER_DIR;
    shopt -s dotglob;
    for f in *; do
      [ \"\$f\" = '.git' ] && continue;
      cp -a \"\$f\" $BACKUP_DIR/;
    done;
    shopt -u dotglob;
    echo 'Backup created at $BACKUP_DIR (including .htaccess)';
  else
    echo 'No existing deploy found — skipping backup (first deploy)';
  fi;

  echo '--- Step 2: Deploy new version ---';
  cd $SERVER_DIR;
  if [ ! -d .git ]; then
    git init && git remote add origin $SERVER_REMOTE_URL && git fetch origin deploy && git checkout -f -b deploy origin/deploy;
  else
    git fetch origin deploy && git reset --hard origin/deploy;
  fi;

  echo '--- Step 3: Health check ---';
  HEALTH_OK=true;
  [ ! -f $SERVER_DIR/index.html ] && echo 'FAIL: index.html missing' && HEALTH_OK=false;
  [ ! -d $SERVER_DIR/assets ] && echo 'FAIL: assets/ missing' && HEALTH_OK=false;
  ls $SERVER_DIR/assets/index-*.js 1>/dev/null 2>&1 || { echo 'FAIL: JS bundle missing'; HEALTH_OK=false; };
  ls $SERVER_DIR/assets/index-*.css 1>/dev/null 2>&1 || { echo 'FAIL: CSS bundle missing'; HEALTH_OK=false; };
  [ ! -f $SERVER_DIR/.htaccess ] && echo 'WARNING: .htaccess missing!';

  if [ \"\$HEALTH_OK\" = true ]; then
    echo 'Health check PASSED';
    echo 'Deploy successful!';
  else
    echo 'Health check FAILED — rolling back...';
    if [ -d $BACKUP_DIR ] && [ -n \"\$(ls -A $BACKUP_DIR 2>/dev/null)\" ]; then
      cd $SERVER_DIR;
      shopt -s dotglob;
      for f in *; do
        [ \"\$f\" = '.htaccess' ] && continue;
        [ \"\$f\" = '.git' ] && continue;
        rm -rf \"\$f\";
      done;
      shopt -u dotglob;
      cp -a $BACKUP_DIR/* $SERVER_DIR/;
      echo 'ROLLED BACK to previous version!';
    else
      echo 'ERROR: No backup available to rollback! Manual fix required.';
    fi;
    exit 1;
  fi;
"

if [ "$DEPLOY_CHOICE" = "1" ]; then
  echo -e "\n${YELLOW}[4/4] Deploying on server via SSH...${NC}"
  ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_IP" "$DEPLOY_CMD"
  echo -e "\n${GREEN}=== Deploy complete! Server is live ===${NC}"
else
  echo -e "\n${YELLOW}[4/4] Run these commands on MobaXterm (copy one by one):${NC}"
  echo -e ""
  echo -e "${CYAN}# Step 1: Backup current version${NC}"
  echo -e "${GREEN}cd $SERVER_DIR && mkdir -p $BACKUP_DIR && shopt -s dotglob && for f in *; do [ \"\$f\" = '.git' ] && continue; cp -a \"\$f\" $BACKUP_DIR/; done && shopt -u dotglob && echo 'Backup done'${NC}"
  echo -e ""
  echo -e "${CYAN}# Step 2: Deploy new version${NC}"
  echo -e "${GREEN}cd $SERVER_DIR && git fetch origin deploy && git reset --hard origin/deploy${NC}"
  echo -e ""
  echo -e "${CYAN}# Step 3: Health check (run this to verify)${NC}"
  echo -e "${GREEN}ls $SERVER_DIR/index.html $SERVER_DIR/assets/index-*.js $SERVER_DIR/assets/index-*.css && echo 'Health check PASSED' || echo 'Health check FAILED'${NC}"
  echo -e ""
  echo -e "${CYAN}# Step 4: Only if health check FAILED — rollback${NC}"
  echo -e "${GREEN}cd $SERVER_DIR && shopt -s dotglob && for f in *; do [ \"\$f\" = '.htaccess' ] && continue; [ \"\$f\" = '.git' ] && continue; rm -rf \"\$f\"; done && shopt -u dotglob && cp -a $BACKUP_DIR/* $SERVER_DIR/ && echo 'Rolled back'${NC}"
  echo -e ""
  echo -e "${YELLOW}-------------------------------------------${NC}"
fi
