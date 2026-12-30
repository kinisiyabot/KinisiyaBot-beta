#!/usr/bin/env bash
# تثبيت/تحديث البوت على Termux بأمر واحد:
#   bash scripts/install-termux.sh
# كيتكلف بـ: الحزم الأساسية، تثبيت node_modules، ورقعة Baileys ديال حزمة الملصقات.
set -e
cd "$(dirname "$0")/.."

say() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }

missing=""
for bin in node npm git ffmpeg; do
  command -v "$bin" >/dev/null 2>&1 || missing="$missing $bin"
done

if [ -n "$missing" ]; then
  say "📦 تثبيت الحزم الناقصة:$missing"
  pkg install -y nodejs-lts git ffmpeg
fi

# Baileys كيطلب libsignal من git+ssh؛ بلا مفاتيح SSH كيطيح التثبيت.
git config --global url."https://github.com/".insteadOf ssh://git@github.com/ || true

say "📥 تثبيت المكتبات (node_modules) — يمكن ياخد شي دقائق"
npm install --no-audit --no-fund

say "🩹 رقعة Baileys (حزمة الملصقات)"
node scripts/patch-baileys.mjs || true

say "✅ سالا. شغّل البوت بـ: node index.js"
