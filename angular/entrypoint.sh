#!/bin/sh
set -e

# Replace environment variables in nginx config
echo "Configuring nginx with SERVER_NAME=${SERVER_NAME:-localhost}"
envsubst '${SERVER_NAME}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

# Replace API URL in compiled Angular files if provided
if [ -n "$API_URL" ]; then
    echo "Replacing API_URL in Angular files with: $API_URL"
    # Replace in JavaScript files
    find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$API_URL|g" {} + 2>/dev/null || true
    # Replace in HTML files  
    find /usr/share/nginx/html -type f -name "*.html" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$API_URL|g" {} + 2>/dev/null || true
else
    # Use default if not provided
    DEFAULT_API_URL="https://strategal.com/api"
    echo "Using default API_URL: $DEFAULT_API_URL"
    find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$DEFAULT_API_URL|g" {} + 2>/dev/null || true
    find /usr/share/nginx/html -type f -name "*.html" -exec sed -i "s|\\\${API_URL:-https://strategal.com/api}|$DEFAULT_API_URL|g" {} + 2>/dev/null || true
fi

# Switch to nginx user for security
chown -R nginx-user:nginx-user /usr/share/nginx/html

# Start nginx as root (nginx needs root to bind to port 80, then drops privileges)
exec nginx -g "daemon off;"
