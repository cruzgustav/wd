#!/bin/bash
while true; do
  cloudflared tunnel --url http://127.0.0.1:3001 2>&1 | tee /tmp/cloudflared-live.log
  sleep 5
done
