#!/bin/bash
# Fix Wasp SDK build issues - run after wasp generates .wasp/out but before SDK build
set -e
SDK_DIR=".wasp/out/sdk/wasp"

# Install missing type definitions
cd "$(dirname "$0")"
npm install --no-save @types/express-serve-static-core@5.0.0 @types/express@5.0.0 2>/dev/null

# Add CSS module type declarations
cat > "$SDK_DIR/css-modules.d.ts" << 'EOF'
declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}
EOF

# Add ImportMeta.env declaration
cat > "$SDK_DIR/vite-env.d.ts" << 'EOF'
interface ImportMeta {
  readonly env: Record<string, string>;
}
EOF

# Build SDK
cd "$SDK_DIR"
npm run build

echo "SDK patched and built successfully!"
