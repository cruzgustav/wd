#!/bin/bash
cd /home/z/my-project/fend-vitrine-dev
while true; do
  node serve-tunnel.cjs
  sleep 2
done
