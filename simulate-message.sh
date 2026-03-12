#!/bin/bash
# Simulate an inbound customer message via SQS.
# Usage: ./simulate-message.sh [customerId] [channelId] [content]
#
# Defaults to: customer c1, channel 1 (LINE), "Hello from LINE"

export PATH=$PATH:"/c/Program Files/Amazon/AWSCLIV2"

CUSTOMER_ID=${1:-"c1000000-0000-0000-0000-000000000001"}
CHANNEL_ID=${2:-1}
CONTENT=${3:-"Hello from LINE 01"}

aws.exe --endpoint-url=http://localhost:4566 \
  --region us-east-1 \
  --no-sign-request \
  sqs send-message \
  --queue-url http://localhost:4566/000000000000/aura-incoming \
  --message-body "{\"customerId\":\"$CUSTOMER_ID\",\"channelId\":$CHANNEL_ID,\"content\":\"$CONTENT\"}"
