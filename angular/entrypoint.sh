#!/bin/sh
set -e

# Replace environment variables in nginx config
echo "Configuring nginx with SERVER_NAME=${SERVER_NAME:-localhost}"
envsubst '${SERVER_NAME}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

# Determine API URL to use
if [ -n "$API_URL" ]; then
    FINAL_API_URL="$API_URL"
    echo "Using provided API_URL: $FINAL_API_URL"
else
    FINAL_API_URL="https://strategal.com/api"
    echo "Using default API_URL: $FINAL_API_URL"
fi

# Replace API URL in compiled Angular files
echo "Replacing API_URL in Angular files with: $FINAL_API_URL"
# Replace placeholder in JavaScript files
find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$FINAL_API_URL|g" {} + 2>/dev/null || true
# Replace placeholder in HTML files
find /usr/share/nginx/html -type f -name "*.html" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$FINAL_API_URL|g" {} + 2>/dev/null || true

# Also replace common hardcoded localhost URLs (for development leftovers)
find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|http://127.0.0.1:3000/api|$FINAL_API_URL|g" {} + 2>/dev/null || true
find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|http://localhost:3000/api|$FINAL_API_URL|g" {} + 2>/dev/null || true
find /usr/share/nginx/html -type f -name "*.html" -exec sed -i "s|http://127.0.0.1:3000/api|$FINAL_API_URL|g" {} + 2>/dev/null || true
find /usr/share/nginx/html -type f -name "*.html" -exec sed -i "s|http://localhost:3000/api|$FINAL_API_URL|g" {} + 2>/dev/null || true

# Switch to nginx user for security
chown -R nginx-user:nginx-user /usr/share/nginx/html

# Start nginx as root (nginx needs root to bind to port 80, then drops privileges)
exec nginx -g "daemon off;"
