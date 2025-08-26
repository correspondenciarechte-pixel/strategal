set -e

# Default timeout
timeout=15

hostport=$1
shift 1

while [ $# -gt 0 ]; do
    case "$1" in
        -t)
            timeout="$2"
            shift 2
            ;;
        --)
            shift
            break
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Extrae host y port
host=${hostport%:*}
port=${hostport#*:}

echo "Waiting for $host:$port to be ready..."

# Wait loop
while ! nc -z "$host" "$port" > /dev/null 2>&1; do
    ((timeout--))
    if [ $timeout -le 0 ]; then
        echo "Timeout reached. Service not available."
        exit 1
    fi
    sleep 1
done

echo "Service $host:$port is ready!"

if [ $# -gt 0 ]; then
    exec "$@"
fi