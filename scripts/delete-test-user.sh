#!/bin/bash
# Wrapper script for deleting test users

set -e  # Exit on any error

if [ -z "$1" ]; then
    echo "Usage: ./scripts/delete-test-user.sh <email>"
    echo "Example: ./scripts/delete-test-user.sh test@example.com"
    exit 1
fi

# Validate email format
if ! echo "$1" | grep -qE '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'; then
    echo "Error: Invalid email format"
    exit 1
fi

echo "🧹 Cleaning up test user: $1"
echo "================================"

# Set AWS profile if specified
if [ -n "$AWS_PROFILE" ]; then
    echo "Using AWS profile: $AWS_PROFILE"
    export AWS_PROFILE
fi

# Run the TypeScript script
npx ts-node scripts/delete-test-user.ts "$1"

echo "================================"
echo "✅ Cleanup completed for: $1"
