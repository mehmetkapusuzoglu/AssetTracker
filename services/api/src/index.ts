/**
 * Main API entry point
 */

import express from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import { portfolioRoutes } from './presentation/rest/routes/portfolio.routes';
import { assetRoutes } from './presentation/rest/routes/assets.routes';
import { priceRoutes } from './presentation/rest/routes/price.routes';
import { exchangeRateRoutes } from './presentation/rest/routes/exchange-rates.routes';
import { stockRoutes } from './presentation/rest/routes/stock.routes';
import goldRoutes from './presentation/rest/routes/gold.routes';
import currencyRoutes from './presentation/rest/routes/currency.routes';

config();

const app = express();
const PORT = process.env.PORT || 3001; // Use 3001 to avoid conflict with Next.js

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'api', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/v1/portfolios', portfolioRoutes);
app.use('/api/v1/assets', assetRoutes);
app.use('/api/v1/prices', priceRoutes);
app.use('/api/v1/exchange-rates', exchangeRateRoutes);
app.use('/api/v1/stocks', stockRoutes);
app.use('/api/v1/gold', goldRoutes);
app.use('/api/v1/currency', currencyRoutes);

// 404 handler
app.use((req, res) => {
  console.warn(`404 - Route not found: ${req.method} ${req.path}`);
  res.status(404).json({
    error: 'Route not found',
    method: req.method,
    path: req.path,
    availableRoutes: [
      'GET /health',
      'GET /api/v1/prices/current?type=GOLD&symbol=GOLD',
      'POST /api/v1/prices/bulk',
      'GET /api/v1/gold/types',
      'GET /api/v1/gold/details?kod=HH',
      'GET /api/v1/currency/types',
      'GET /api/v1/currency/details?kod=USD',
    ],
  });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 API server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`💰 Price endpoints:`);
  console.log(`   GET  /api/v1/prices/current?type=GOLD&symbol=GOLD`);
  console.log(`   POST /api/v1/prices/bulk`);
  console.log(`🥇 Gold endpoints:`);
  console.log(`   GET  /api/v1/gold/types`);
  console.log(`   GET  /api/v1/gold/details?kod=HH`);
  console.log(`💱 Currency endpoints:`);
  console.log(`   GET  /api/v1/currency/types`);
  console.log(`   GET  /api/v1/currency/details?kod=USD`);
});
