# Web Application

## Development

```bash
npm install
npm run dev
```

The application will be available at http://localhost:3000

## Build

```bash
npm run build
npm start
```

## Troubleshooting

### Workspace dependencies not found

If you get errors about workspace dependencies, install them separately:

```bash
# From root
npm install

# Or install each package
cd ../../packages/shared && npm install
cd ../design-system && npm install
cd ../api-client && npm install
cd ../../apps/web && npm install
```

### Port already in use

Next.js will automatically use the next available port (3001, 3002, etc.)

### TypeScript errors

```bash
npm run type-check
```
