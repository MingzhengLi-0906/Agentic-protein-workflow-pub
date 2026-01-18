# Using pnpm with this project

## Why pnpm?

This project uses **pnpm** instead of npm for faster installs, better disk space usage, and stricter dependency management.

## Install pnpm

If you don't have pnpm installed:

### Windows
```bash
# Using npm
npm install -g pnpm

# Or using PowerShell
iwr https://get.pnpm.io/install.ps1 -useb | iex
```

### macOS/Linux
```bash
# Using npm
npm install -g pnpm

# Or using curl
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

Verify installation:
```bash
pnpm --version
```

## Quick Commands

```bash
# Install dependencies
pnpm install

# Run dev server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Add a package
pnpm add <package-name>

# Add a dev dependency
pnpm add -D <package-name>

# Remove a package
pnpm remove <package-name>
```

## Key Differences from npm

| npm | pnpm |
|-----|------|
| `npm install` | `pnpm install` |
| `npm run dev` | `pnpm dev` *(can omit 'run')* |
| `npm install <pkg>` | `pnpm add <pkg>` |
| `npm uninstall <pkg>` | `pnpm remove <pkg>` |
| `npm update` | `pnpm update` |

## Benefits of pnpm

1. **Faster**: Uses symlinks and content-addressable storage
2. **Disk efficient**: Shared packages across projects
3. **Strict**: Prevents phantom dependencies
4. **Compatible**: Works with npm registry

## Troubleshooting

**pnpm not found?**
- Make sure you installed it globally
- Restart your terminal after installation

**Dependencies not working?**
```bash
# Clear pnpm cache
pnpm store prune

# Clean install
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## Learn More

- [pnpm Documentation](https://pnpm.io/)
- [pnpm vs npm](https://pnpm.io/feature-comparison)
