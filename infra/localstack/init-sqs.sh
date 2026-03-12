#!/bin/bash
awslocal sqs create-queue --queue-name aura-incoming
awslocal sqs create-queue --queue-name aura-outgoing
