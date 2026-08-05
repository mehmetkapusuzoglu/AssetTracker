import { Request, Response } from 'express';
import axios from 'axios';

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';

export class StockController {

  /**
   * Search for stock symbols
   */
  async searchSymbols(req: Request, res: Response) {
    try {
      const { query } = req.query;

      if (!query || typeof query !== 'string' || query.length < 1) {
        return res.status(400).json({
          error: 'Query parameter is required and must be at least 1 character',
        });
      }

      try {
        console.log(`🔍 Searching BIST stocks for: ${query.toUpperCase()}`);
        console.log(`🔑 Using BIST API Key: ${BIST_API_KEY.substring(0, 8)}...`);
        console.log(`🌐 BIST API URL: ${BIST_API_BASE_URL}/api/bist-stocks`);
        
        // Try different header formats - BIST API might use different auth header
        const response = await axios.get(
          `${BIST_API_BASE_URL}/api/bist-stocks`,
          {
            timeout: 10000,
            headers: {
              'X-API-Key': BIST_API_KEY,
              'Authorization': `Bearer ${BIST_API_KEY}`,
              'api-key': BIST_API_KEY,
              'Content-Type': 'application/json',
            },
          }
        );

        console.log('📡 BIST API response status:', response.status);
        console.log('📡 BIST API response data type:', typeof response.data);
        console.log('📡 BIST API response is array:', Array.isArray(response.data));
        console.log('📡 BIST API response first item:', response.data?.[0]);

        // API returns array directly with correct format
        const allStocks = Array.isArray(response.data) ? response.data : [];
        console.log(`📊 Total stocks from BIST API: ${allStocks.length}`);
        
        // Filter stocks based on query
        // Note: Since this is /api/bist-stocks, all stocks should already be BIST stocks
        const filtered = allStocks.filter((stock: any) => {
          // Optional: Double-check it's a BIST stock (but should already be)
          const isBIST = !stock.exchange || stock.exchange === 'BIST' || stock.mic_code === 'XIST';
          if (!isBIST && stock.exchange) {
            console.log(`⚠️ Skipping non-BIST stock: ${stock.symbol} (exchange: ${stock.exchange})`);
            return false;
          }
          
          // Filter by query (symbol + company name, TR-normalized)
          const normalize = (value: string) =>
            String(value || '')
              .toLocaleLowerCase('tr-TR')
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/ı/g, 'i')
              .replace(/ğ/g, 'g')
              .replace(/ü/g, 'u')
              .replace(/ş/g, 's')
              .replace(/ö/g, 'o')
              .replace(/ç/g, 'c')
              .trim();

          const queryNorm = normalize(query);
          const symbol = normalize(stock.symbol || '');
          const name = normalize(stock.name || '');
          return (
            symbol.includes(queryNorm) ||
            name.includes(queryNorm) ||
            name.split(/\s+/).some((w) => w.includes(queryNorm))
          );
        });

        console.log(`📊 Filtered stocks count: ${filtered.length}`);

        // Map to expected format (API already returns correct format)
        const symbols = filtered.map((stock: any) => ({
          symbol: stock.symbol || '',
          name: stock.name || '',
          currency: stock.currency || 'TRY',
          exchange: stock.exchange || 'BIST',
          country: stock.country || 'Turkey',
        }));

        console.log(`✅ Returning ${symbols.length} filtered BIST stocks`);

        res.json({ symbols });
      } catch (apiError: any) {
        console.error('❌ BIST API error:', {
          message: apiError.message,
          response: apiError.response?.data,
          status: apiError.response?.status,
        });
        return res.status(500).json({
          error: 'Failed to search stocks',
          message: apiError.message,
          details: apiError.response?.data,
        });
      }
    } catch (error: any) {
      console.error('Stock controller error:', error);
      res.status(500).json({
        error: 'Failed to search symbols',
        message: error.message,
      });
    }
  }

  /**
   * Get stock details (name, current price, currency) by symbol
   */
  async getStockDetails(req: Request, res: Response) {
    try {
      const { symbol } = req.query;

      if (!symbol || typeof symbol !== 'string') {
        return res.status(400).json({
          error: 'Symbol parameter is required',
        });
      }

      try {
        console.log(`🔍 Getting stock price for: ${symbol.toUpperCase()}`);
        console.log(`🔑 Using BIST API Key: ${BIST_API_KEY.substring(0, 8)}...`);
        console.log(`🌐 BIST API URL: ${BIST_API_BASE_URL}/api/bist-stock-price/${symbol.toUpperCase()}`);
        
        const response = await axios.get(
          `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol.toUpperCase())}`,
          {
            timeout: 5000,
            headers: {
              'X-API-Key': BIST_API_KEY,
              'Content-Type': 'application/json',
            },
          }
        );

        console.log('📡 BIST price response:', response.data);

        const lastPrice = response.data.last_price || null;
        const stockName = response.data.name || symbol.toUpperCase();

        const responseData = {
          symbol: symbol.toUpperCase(),
          name: stockName,
          currentPrice: lastPrice ? parseFloat(String(lastPrice)) : null,
          currency: response.data.currency || 'TRY',
          priceAvailable: lastPrice !== null && lastPrice !== undefined,
        };

        if (!lastPrice) {
          responseData.message = 'Price not available. Please enter manually.';
        }

        console.log(`✅ Returning stock details:`, responseData);

        res.json(responseData);
      } catch (apiError: any) {
        console.error(`❌ BIST API error for ${symbol}:`, {
          message: apiError.message,
          response: apiError.response?.data,
          status: apiError.response?.status,
        });
        
        // Return partial data if available
        if (apiError.response?.status === 404) {
          return res.json({
            symbol: symbol.toUpperCase(),
            name: symbol.toUpperCase(),
            currentPrice: null,
            currency: 'TRY',
            priceAvailable: false,
            message: 'Stock not found. Please enter price manually.',
          });
        }
        
        return res.status(500).json({
          error: 'Failed to get stock price',
          message: apiError.message,
          symbol,
        });
      }
    } catch (error: any) {
      console.error('Stock controller error:', error);
      res.status(500).json({
        error: 'Failed to get stock details',
        message: error.message,
      });
    }
  }
}
