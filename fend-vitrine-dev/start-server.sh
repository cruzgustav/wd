#!/bin/bash
cd /home/z/my-project/fend-vitrine-dev
while true; do
  node serve.cjs 2>/tmp/fend-vitrine-dev-err.log
  sleep 1
done
