#!/usr/bin/env bash
# install.sh - Interactive remote skill installer for coding agents
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/pxuanbach/the-skills/main/install.sh | bash
# Or:
#   ./install.sh [--targets pi,claude,antigravity,codex,opencode,common,all] [--skills wiki-manager,constructor,all]

set -e

REPO_OWNER="pxuanbach"
REPO_NAME="the-skills"
BRANCH="main"

# Color helpers
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
MAGENTA='\033[0;35m'
GRAY='\033[0;90m'
NC='\033[0m'

# Fallback skills
FALLBACK_SKILLS=(
  "antigravity-cli"
  "clarify-and-prompt"
  "constructor"
  "init-agents"
  "quality-reviewer"
  "read-paper"
  "re-present"
  "requirement-analyzer"
  "research-workflow"
  "review-skill"
  "screenshot"
  "security-reviewer"
  "user-designer"
  "wiki-manager"
  "write-paper"
)

# Parse args
CLI_TARGETS=""
CLI_SKILLS=""

while [[ "$#" -gt 0 ]]; do
  case $1 in
    --targets) CLI_TARGETS="$2"; shift ;;
    --skills) CLI_SKILLS="$2"; shift ;;
    *) echo "Unknown parameter: $1"; exit 1 ;;
  esac
  shift
done

get_target_path() {
  case "$1" in
    pi) echo "$HOME/.pi/agent/skills" ;;
    claude) echo "$HOME/.claude/skills" ;;
    antigravity) echo "$HOME/.gemini/config/skills" ;;
    codex) echo "$HOME/.codex/skills" ;;
    opencode) echo "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills" ;;
    common) echo "$HOME/.agents/skills" ;;
    *) echo "" ;;
  esac
}

get_target_name() {
  case "$1" in
    pi) echo "Pi Agent" ;;
    claude) echo "Claude Code" ;;
    antigravity) echo "Antigravity / Gemini CLI" ;;
    codex) echo "OpenAI Codex CLI" ;;
    opencode) echo "OpenCode" ;;
    common) echo "Common" ;;
    *) echo "$1" ;;
  esac
}

# Fetch remote skill list
fetch_skills() {
  local list
  list=$(curl -s "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/contents/skills" 2>/dev/null | grep '"name":' | grep -v 'skills' | sed -E 's/.*"name": "([^"]+)".*/\1/' || true)
  if [ -n "$list" ]; then
    echo "$list"
  else
    printf "%s\n" "${FALLBACK_SKILLS[@]}"
  fi
}

# Repo file tree, fetched once and cached (unauthenticated GitHub API is limited to 60 req/hour)
TREE_BLOBS=""
load_tree() {
  [ -n "$TREE_BLOBS" ] && return 0
  local tree_json
  tree_json=$(curl -sSL "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/git/trees/$BRANCH?recursive=1" 2>/dev/null || true)
  # The tree lists directories ("type": "tree") and files ("type": "blob"); keep files only.
  # Directory entries would otherwise be downloaded as files (e.g. a file named "references"),
  # which then collides with mkdir for the real directory.
  TREE_BLOBS=$(echo "$tree_json" \
    | grep -E '^[[:space:]]*"(path|type)":' \
    | sed -E 's/.*": "([^"]*)".*/\1/' \
    | paste - - \
    | awk -F'\t' '$2 == "blob" { print $1 }' || true)
}

download_skill() {
  local skill="$1"
  local dest_dir="$2"
  local target_path="$dest_dir/$skill"
  # Overwrite: remove any previous install (file or directory) before copying
  rm -rf "$target_path"
  mkdir -p "$target_path"
  echo -e "  -> Installing '${CYAN}$skill${NC}'..."

  load_tree
  local files
  files=$(echo "$TREE_BLOBS" | grep "^skills/$skill/" || true)

  if [ -z "$files" ]; then
    echo -e "    ${YELLOW}[WARN] Could not list files for '$skill' (GitHub API rate limit or offline?). Installing SKILL.md only.${NC}"
    files="skills/$skill/SKILL.md"
  fi

  local failed=0
  for file in $files; do
    local subpath="${file#skills/$skill/}"
    local dest_file="$target_path/$subpath"
    mkdir -p "$(dirname "$dest_file")"
    # -f: fail on HTTP errors instead of saving the error page as the file
    if ! curl -fsSL "https://raw.githubusercontent.com/$REPO_OWNER/$REPO_NAME/$BRANCH/$file" -o "$dest_file"; then
      echo -e "    ${YELLOW}[WARN] Failed to download $file${NC}"
      failed=1
    fi
  done
  if [ "$failed" -eq 1 ]; then
    echo -e "    ${YELLOW}[PARTIAL] Installed $skill with errors${NC}"
  else
    echo -e "    ${GREEN}[OK] Installed $skill${NC}"
  fi
}

echo -e "${CYAN}==========================================================${NC}"
echo -e "${YELLOW}         AI Agent Skills Installer ($REPO_NAME)           ${NC}"
echo -e "${CYAN}==========================================================${NC}\n"

# 1. Target Agent Selection
CHOSEN_TARGETS=()
if [ -n "$CLI_TARGETS" ]; then
  if [ "$CLI_TARGETS" = "all" ]; then
    CHOSEN_TARGETS=("pi" "claude" "antigravity" "codex" "opencode" "common")
  else
    IFS=',' read -ra ADDR <<< "$CLI_TARGETS"
    for i in "${ADDR[@]}"; do CHOSEN_TARGETS+=("$(echo "$i" | tr -d ' ')"); done
  fi
else
  echo -e "${YELLOW}1. Select Coding Agent(s) to install skills to:${NC}"
  echo "  [1] Pi Agent (~/.pi/agent/skills)"
  echo "  [2] Claude Code (~/.claude/skills)"
  echo "  [3] Antigravity / Gemini CLI (~/.gemini/config/skills)"
  echo "  [4] OpenAI Codex CLI (~/.codex/skills)"
  echo "  [5] OpenCode (~/.config/opencode/skills)"
  echo "  [6] Common (~/.agents/skills)"
  echo "  [A] All Agents"
  echo ""
  read -p "Enter selections separated by comma (e.g. 1,2) [default: A]: " target_input < /dev/tty || target_input="A"
  target_input="${target_input:-A}"

  if [[ "$target_input" =~ ^[Aa]$ ]]; then
    CHOSEN_TARGETS=("pi" "claude" "antigravity" "codex" "opencode" "common")
  else
    IFS=',' read -ra ADDR <<< "$target_input"
    for choice in "${ADDR[@]}"; do
      case "$(echo "$choice" | tr -d ' ')" in
        1) CHOSEN_TARGETS+=("pi") ;;
        2) CHOSEN_TARGETS+=("claude") ;;
        3) CHOSEN_TARGETS+=("antigravity") ;;
        4) CHOSEN_TARGETS+=("codex") ;;
        5) CHOSEN_TARGETS+=("opencode") ;;
        6) CHOSEN_TARGETS+=("common") ;;
      esac
    done
  fi
fi

if [ ${#CHOSEN_TARGETS[@]} -eq 0 ]; then
  echo -e "${YELLOW}No agent target selected. Exiting.${NC}"
  exit 0
fi

# 2. Skill Selection
ALL_SKILLS=()
while IFS= read -r line; do
  [ -n "$line" ] && ALL_SKILLS+=("$line")
done < <(fetch_skills)

CHOSEN_SKILLS=()
if [ -n "$CLI_SKILLS" ]; then
  if [ "$CLI_SKILLS" = "all" ]; then
    CHOSEN_SKILLS=("${ALL_SKILLS[@]}")
  else
    IFS=',' read -ra ADDR <<< "$CLI_SKILLS"
    for i in "${ADDR[@]}"; do CHOSEN_SKILLS+=("$(echo "$i" | tr -d ' ')"); done
  fi
else
  echo -e "\n${YELLOW}2. Select Skill(s) to download and install:${NC}"
  for i in "${!ALL_SKILLS[@]}"; do
    printf "  [%2d] %s\n" "$((i+1))" "${ALL_SKILLS[$i]}"
  done
  echo "  [ A] All Skills"
  echo ""
  read -p "Enter skill numbers separated by comma (e.g. 1,3,9) [default: A]: " skill_input < /dev/tty || skill_input="A"
  skill_input="${skill_input:-A}"

  if [[ "$skill_input" =~ ^[Aa]$ ]]; then
    CHOSEN_SKILLS=("${ALL_SKILLS[@]}")
  else
    IFS=',' read -ra ADDR <<< "$skill_input"
    for choice in "${ADDR[@]}"; do
      num="$(echo "$choice" | tr -d ' ')"
      if [[ "$num" =~ ^[0-9]+$ ]] && [ "$num" -ge 1 ] && [ "$num" -le "${#ALL_SKILLS[@]}" ]; then
        CHOSEN_SKILLS+=("${ALL_SKILLS[$((num-1))]}")
      fi
    done
  fi
fi

if [ ${#CHOSEN_SKILLS[@]} -eq 0 ]; then
  echo -e "${YELLOW}No skills selected. Exiting.${NC}"
  exit 0
fi

echo -e "\n${YELLOW}Starting Installation...${NC}"
echo -e "${GRAY}Selected Skills: ${CHOSEN_SKILLS[*]}${NC}\n"

for target in "${CHOSEN_TARGETS[@]}"; do
  dest="$(get_target_path "$target")"
  name="$(get_target_name "$target")"
  echo -e "${MAGENTA}==> Target: $name ($dest)${NC}"
  mkdir -p "$dest"
  for skill in "${CHOSEN_SKILLS[@]}"; do
    download_skill "$skill" "$dest"
  done
  echo ""
done

echo -e "${GREEN}Installation completed successfully!${NC}"
echo -e "${CYAN}Restart or refresh your coding agent to load the new skills.${NC}\n"
