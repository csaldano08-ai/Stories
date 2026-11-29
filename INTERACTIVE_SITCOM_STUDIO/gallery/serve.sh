#!/bin/sh
# Character Design Lab — local gallery. Serves the project folder on localhost only (nothing is published).
cd "$(dirname "$0")/.." && echo "open http://localhost:8080/gallery/" && python3 -m http.server 8080 --bind 127.0.0.1
