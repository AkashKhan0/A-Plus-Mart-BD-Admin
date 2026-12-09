import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { SEED_PRODUCTS } from './src/data/seedProducts.ts';
import type { ContentBlock, Product, ProductPayload } from './src/types/product.ts';
import { blocksToHtml, calculateDiscountPercent } from './src/utils/descriptionRenderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'products.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads', 'products');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readProducts(): Product[] {
  ensureDirs();
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_PRODUCTS, null, 2), 'utf-8');
    return [...SEED_PRODUCTS];
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_PRODUCTS];
  } catch {
    return [...SEED_PRODUCTS];
  }
}

function writeProducts(products: Product[]) {
  ensureDirs();
  fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf-8');
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `product-${Date.now()}`;
}

function makeUniqueSlug(baseName: string, existing: Product[], ignoreId?: number): string {
  const base = slugify(baseName);
  let candidate = base;
  let counter = 2;
  while (existing.some((p) => p.slug === candidate && p.id !== ignoreId)) {
    candidate = `${base}-${counter}`;
    counter++;
  }
  return candidate;
}

function serializeForApi(product: Product, baseUrl: string) {
  const resolveImage = (img: string) => {
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:')) {
      return img;
    }
    return `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`;
  };

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand_name: product.brand_name,
    category: product.category,
    sku: product.sku,
    short_title: product.short_title,
    regular_price: product.regular_price,
    offer_price: product.offer_price,
    discount_percent: calculateDiscountPercent(product.regular_price, product.offer_price),
    currency: 'BDT',
    images: product.images.slice(0, 10).map(resolveImage),
    short_description: {
      blocks: product.short_description,
      html: blocksToHtml(product.short_description),
    },
    details_description: {
      blocks: product.details_description,
      html: blocksToHtml(product.details_description),
    },
    colors: product.colors,
    sizes: product.sizes,
    stock_qty: product.stock_qty,
    status: product.status,
    created_at: product.created_at,
    updated_at: product.updated_at,
    api_url: `${baseUrl}/api/products/${product.id}`,
  };
}

function sanitizeBlocks(raw: unknown): ContentBlock[] {
  if (!Array.isArray(raw)) return [];
  const clean: ContentBlock[] = [];
  for (const b of raw) {
    if (!b || typeof b !== 'object') continue;
    const item = b as Record<string, unknown>;
    if (item.type === 'paragraph') {
      clean.push({
        id: typeof item.id === 'string' ? item.id : `blk-${Date.now()}-${clean.length}`,
        type: 'paragraph',
        text: typeof item.text === 'string' ? item.text : '',
      });
    } else if (item.type === 'list') {
      const items = Array.isArray(item.items)
        ? item.items.filter((x): x is string => typeof x === 'string')
        : [];
      clean.push({
        id: typeof item.id === 'string' ? item.id : `blk-${Date.now()}-${clean.length}`,
        type: 'list',
        style: item.style === 'numbered' ? 'numbered' : 'bullet',
        items,
      });
    }
  }
  return clean;
}

async function startServer() {
  ensureDirs();
  readProducts();

  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.use('/api', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.post('/api/upload-image', (req, res) => {
    const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ success: false, message: 'Image data is required.' });
      return;
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ success: false, message: 'Unsupported image format. Use PNG, JPG, or WebP.' });
      return;
    }

    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const safeBase = (filename || 'product')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40);
    const finalName = `${safeBase}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const targetPath = path.join(UPLOADS_DIR, finalName);

    fs.writeFileSync(targetPath, Buffer.from(match[2], 'base64'));
    res.status(201).json({
      success: true,
      url: `/uploads/products/${finalName}`,
    });
  });

  app.get('/api/products', (req, res) => {
    const products = readProducts();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    const brandFilter = typeof req.query.brand === 'string' ? req.query.brand.trim().toLowerCase() : '';
    const categoryFilter = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const searchFilter = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const format = typeof req.query.format === 'string' ? req.query.format : 'api';

    const filtered = products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (brandFilter && p.brand_name.toLowerCase() !== brandFilter) return false;
      if (categoryFilter && p.category.toLowerCase() !== categoryFilter) return false;
      if (searchFilter) {
        const hay = `${p.name} ${p.brand_name} ${p.sku} ${p.short_title} ${p.category}`.toLowerCase();
        if (!hay.includes(searchFilter)) return false;
      }
      return true;
    });

    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    if (format === 'raw') {
      res.json({
        success: true,
        store: 'A Plus Mart BD',
        total: filtered.length,
        products: filtered,
      });
      return;
    }

    res.json({
      success: true,
      store: 'A Plus Mart BD',
      total: filtered.length,
      products: filtered.map((p) => serializeForApi(p, baseUrl)),
    });
  });

  app.get('/api/products/:idOrSlug', (req, res) => {
    const products = readProducts();
    const param = req.params.idOrSlug;
    const numericId = Number(param);
    const product = products.find((p) =>
      Number.isInteger(numericId) && numericId > 0 ? p.id === numericId : p.slug === param
    );

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }

    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    res.json({
      success: true,
      store: 'A Plus Mart BD',
      product: serializeForApi(product, baseUrl),
    });
  });

  app.post('/api/products', (req, res) => {
    const body = req.body as Partial<ProductPayload>;
    if (!body.name || !body.name.trim()) {
      res.status(400).json({ success: false, message: 'Product name is required.' });
      return;
    }
    if (!body.brand_name || !body.brand_name.trim()) {
      res.status(400).json({ success: false, message: 'Brand name is required.' });
      return;
    }

    const products = readProducts();
    const nextId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const now = new Date().toISOString();

    const images = Array.isArray(body.images)
      ? body.images.filter((i): i is string => typeof i === 'string' && i.trim().length > 0).slice(0, 10)
      : [];

    const regularPrice = Number(body.regular_price) || 0;
    const rawOffer = body.offer_price !== null && body.offer_price !== undefined && body.offer_price !== ('' as unknown as number)
      ? Number(body.offer_price)
      : null;

    const newProduct: Product = {
      id: nextId,
      slug: makeUniqueSlug(body.name, products),
      name: body.name.trim(),
      brand_name: body.brand_name.trim(),
      category: (body.category || 'General').trim(),
      sku: (body.sku || `APM-${nextId}`).trim(),
      short_title: (body.short_title || '').trim(),
      regular_price: regularPrice,
      offer_price: rawOffer && rawOffer > 0 ? rawOffer : null,
      images,
      short_description: sanitizeBlocks(body.short_description),
      details_description: sanitizeBlocks(body.details_description),
      colors: Array.isArray(body.colors) ? body.colors : [],
      sizes: Array.isArray(body.sizes) ? body.sizes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0) : [],
      stock_qty: Number(body.stock_qty) || 0,
      status: body.status === 'draft' ? 'draft' : 'active',
      created_at: now,
      updated_at: now,
    };

    const updated = [newProduct, ...products];
    writeProducts(updated);
    res.status(201).json({ success: true, product: newProduct });
  });

  app.put('/api/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const products = readProducts();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }

    const body = req.body as Partial<ProductPayload>;
    const existing = products[idx];

    const name = body.name !== undefined ? body.name.trim() : existing.name;
    const brandName = body.brand_name !== undefined ? body.brand_name.trim() : existing.brand_name;
    if (!name || !brandName) {
      res.status(400).json({ success: false, message: 'Product name and brand name are required.' });
      return;
    }

    const images = body.images !== undefined
      ? (Array.isArray(body.images)
          ? body.images.filter((i): i is string => typeof i === 'string' && i.trim().length > 0).slice(0, 10)
          : existing.images)
      : existing.images;

    const regularPrice = body.regular_price !== undefined ? Number(body.regular_price) || 0 : existing.regular_price;
    const rawOffer = body.offer_price !== undefined
      ? (body.offer_price !== null && Number(body.offer_price) > 0 ? Number(body.offer_price) : null)
      : existing.offer_price;

    const updatedProduct: Product = {
      ...existing,
      slug: name !== existing.name ? makeUniqueSlug(name, products, id) : existing.slug,
      name,
      brand_name: brandName,
      category: body.category !== undefined ? body.category.trim() : existing.category,
      sku: body.sku !== undefined ? body.sku.trim() : existing.sku,
      short_title: body.short_title !== undefined ? body.short_title.trim() : existing.short_title,
      regular_price: regularPrice,
      offer_price: rawOffer,
      images,
      short_description: body.short_description !== undefined ? sanitizeBlocks(body.short_description) : existing.short_description,
      details_description: body.details_description !== undefined ? sanitizeBlocks(body.details_description) : existing.details_description,
      colors: body.colors !== undefined ? body.colors : existing.colors,
      sizes: body.sizes !== undefined ? body.sizes.filter((s) => s.trim().length > 0) : existing.sizes,
      stock_qty: body.stock_qty !== undefined ? Number(body.stock_qty) || 0 : existing.stock_qty,
      status: body.status === 'draft' ? 'draft' : body.status === 'active' ? 'active' : existing.status,
      updated_at: new Date().toISOString(),
    };

    products[idx] = updatedProduct;
    writeProducts(products);
    res.json({ success: true, product: updatedProduct });
  });

  app.delete('/api/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const products = readProducts();
    const exists = products.some((p) => p.id === id);
    if (!exists) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }
    const next = products.filter((p) => p.id !== id);
    writeProducts(next);
    res.json({ success: true, message: 'Product deleted.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A Plus Mart BD Admin Studio running at http://localhost:${PORT}`);
  });
}

startServer();
