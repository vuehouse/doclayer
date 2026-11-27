#!/bin/bash
# Simple script to source .env files from all packages and apps

# Source root .env(s)
if [ -f ".env" ]; then
    echo "Sourcing .env from root"
    while IFS= read -r line; do
        if [[ -n "$line" && ! "$line" =~ ^[[:space:]]*# ]]; then
            if [[ "$line" == *"="* ]]; then
                export "$line"
                echo "  Exported: ${line%%=*}"
            fi
        fi
    done < .env
fi
# Go through apps directory
# Source apps .env(s)
if [ -d "apps" ]; then
    for app in apps/*/; do
        if [ -d "$app" ]; then
            if [ -f "${app}.env" ]; then
                echo "Sourcing .env from $app"
                while IFS= read -r line; do
                    if [[ -n "$line" && ! "$line" =~ ^[[:space:]]*# ]]; then
                        if [[ "$line" == *"="* ]]; then
                            export "$line"
                            echo "  Exported: ${line%%=*}"
                        fi
                    fi
                done < "${app}.env"
            fi
        fi
    done
fi
# Go through packages directory
# Source packages .env(s)
if [ -d "packages" ]; then
    find packages -name ".env" -type f | while read -r env_file; do
        pkg_dir=$(dirname "$env_file")
        echo "Sourcing .env from $pkg_dir"
        while IFS= read -r line; do
            if [[ -n "$line" && ! "$line" =~ ^[[:space:]]*# ]]; then
                if [[ "$line" == *"="* ]]; then
                    export "$line"
                    echo "  Exported: ${line%%=*}"
                fi
            fi
        done < "$env_file"
    done
fi

echo "Done sourcing .env files"