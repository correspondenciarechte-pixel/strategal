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
    FINAL_API_URL="https://strategalsl.com/api"
    echo "Using default API_URL: $FINAL_API_URL"
fi

# Replace API URL in compiled Angular files
echo "Replacing API_URL in Angular files with: $FINAL_API_URL"

# Extract base URL and API path for flexible replacements
BASE_URL=$(echo "$FINAL_API_URL" | sed 's|/api$||')
FULL_API_URL="$FINAL_API_URL"
# Remove protocol for some replacements
API_URL_NO_PROTO=$(echo "$FULL_API_URL" | sed 's|^https\?://||')

# Replace in all JavaScript files (including minified)
echo "Replacing in JavaScript files..."
for file in $(find /usr/share/nginx/html -type f \( -name "*.js" -o -name "*.mjs" \)); do
    # Replace placeholder
    sed -i "s|\\\${API_URL:-https://strategalsl.com/api}|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|\\\${API_URL:-https://strategal.com/api}|$FULL_API_URL|g" "$file" 2>/dev/null || true
    # Replace various localhost patterns (with escaping)
    sed -i "s|http://127\.0\.0\.1:3000/api|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|http://localhost:3000/api|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|http://127\.0\.0\.1:3000|$BASE_URL|g" "$file" 2>/dev/null || true
    sed -i "s|http://localhost:3000|$BASE_URL|g" "$file" 2>/dev/null || true
    # Replace without protocol (for minified code that might have it differently)
    sed -i "s|127\.0\.0\.1:3000/api|$API_URL_NO_PROTO|g" "$file" 2>/dev/null || true
    sed -i "s|localhost:3000/api|$API_URL_NO_PROTO|g" "$file" 2>/dev/null || true
done

# Replace in HTML files
echo "Replacing in HTML files..."
for file in $(find /usr/share/nginx/html -type f -name "*.html"); do
    sed -i "s|\\\${API_URL:-https://strategalsl.com/api}|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|\\\${API_URL:-https://strategal.com/api}|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|http://127\.0\.0\.1:3000/api|$FULL_API_URL|g" "$file" 2>/dev/null || true
    sed -i "s|http://localhost:3000/api|$FULL_API_URL|g" "$file" 2>/dev/null || true
done

echo "API URL replacement completed. Final API URL: $FULL_API_URL"

# Switch to nginx user for security
chown -R nginx-user:nginx-user /usr/share/nginx/html

# Start nginx as root (nginx needs root to bind to port 80, then drops privileges)
exec nginx -g "daemon off;"
