#!/bin/sh
set -eu
API_BASE="${PUBLIC_API_BASE:-https://api-funnelens.bwx1y.my.id}"
printf 'window.__FUNNELLENS_CONFIG__ = { apiBase: "%s" };\n' "$API_BASE" > /usr/share/nginx/html/config.js
