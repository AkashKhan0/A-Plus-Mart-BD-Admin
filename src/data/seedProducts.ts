import type { Product } from '../types/product';

export const SEED_PRODUCTS: Product[] = [
  {
    id: 1,
    slug: 'aeterna-stealth-chronograph-watch',
    name: 'Aeterna Stealth Chronograph Watch',
    brand_name: 'Aeterna Horology',
    category: 'Watches & Accessories',
    sku: 'APM-WCH-104',
    short_title: 'Sapphire crystal · 42mm matte PVD steel case',
    regular_price: 14500,
    offer_price: 11800,
    images: [
      '/src/assets/images/product_watch_chronograph_1796795440230.jpg',
    ],
    short_description: [
      {
        id: 'sd-1',
        type: 'paragraph',
        text: 'Engineered with a bead-blasted 316L stainless steel case and Japanese Miyota quartz chronograph movement for daily precision.',
      },
      {
        id: 'sd-2',
        type: 'list',
        style: 'bullet',
        items: [
          'Anti-reflective scratch-resistant sapphire crystal',
          'Quick-release full-grain calfskin strap (20mm)',
          '5 ATM water resistance for everyday wear',
        ],
      },
    ],
    details_description: [
      {
        id: 'dd-1',
        type: 'paragraph',
        text: 'Designed for minimalists who value tactile weight and crisp legibility. The recessed sub-dials track 60-minute intervals, 24-hour time, and running seconds without visual clutter.',
      },
      {
        id: 'dd-2',
        type: 'list',
        style: 'numbered',
        items: [
          'Case Diameter: 42mm · Case Thickness: 10.4mm',
          'Movement: Miyota 6S21 Chronograph Quartz',
          'Battery Life: Up to 36 months with 2-year official warranty',
          'Box Includes: Presentation case, warranty card, and microfiber cloth',
        ],
      },
    ],
    colors: [
      { id: 'c1', name: 'Matte Obsidian', hex: '#1E293B', stock: 18 },
      { id: 'c2', name: 'Slate Titanium', hex: '#64748B', stock: 12 },
    ],
    sizes: ['40mm', '42mm'],
    stock_qty: 30,
    status: 'active',
    created_at: '2026-12-01T10:15:00Z',
    updated_at: '2026-12-08T09:30:00Z',
  },
  {
    id: 2,
    slug: 'stride-knit-urban-runner-v2',
    name: 'Stride Knit Urban Runner V2',
    brand_name: 'Kinetix Footwear',
    category: 'Footwear',
    sku: 'APM-SHOE-208',
    short_title: 'Breathable 3D knit upper · dual-density EVA sole',
    regular_price: 5800,
    offer_price: 4450,
    images: [
      '/src/assets/images/product_sneaker_runner_1796795439733.jpg',
    ],
    short_description: [
      {
        id: 'sd-3',
        type: 'list',
        style: 'bullet',
        items: [
          'Micro-perforated engineered mesh for Dhaka humidity',
          'High-rebound EVA midsole cushioning',
          'Slip-resistant lugged rubber outsole',
        ],
      },
    ],
    details_description: [
      {
        id: 'dd-3',
        type: 'paragraph',
        text: 'Built for all-day city walking and light training sessions. The anatomical heel collar prevents friction while reinforced midfoot overlays stabilize lateral movement.',
      },
      {
        id: 'dd-4',
        type: 'paragraph',
        text: 'Care instructions: Spot clean with mild soap and cold water. Air dry away from direct sunlight.',
      },
    ],
    colors: [
      { id: 'c3', name: 'Oatmeal & Charcoal', hex: '#E5E0D8', stock: 24 },
      { id: 'c4', name: 'Carbon Black', hex: '#18181B', stock: 15 },
      { id: 'c5', name: 'Stone Grey', hex: '#94A3B8', stock: 10 },
    ],
    sizes: ['40', '41', '42', '43', '44'],
    stock_qty: 49,
    status: 'active',
    created_at: '2026-12-02T14:20:00Z',
    updated_at: '2026-12-07T16:45:00Z',
  },
  {
    id: 3,
    slug: 'acoustiq-anc-studio-headphones',
    name: 'Acoustiq ANC Studio Wireless Headphones',
    brand_name: 'Acoustiq Audio',
    category: 'Electronics & Audio',
    sku: 'APM-AUD-312',
    short_title: 'Hybrid active noise cancellation · 45hr battery',
    regular_price: 9200,
    offer_price: 7600,
    images: [
      '/src/assets/images/product_headphones_studio_1796795439554.jpg',
    ],
    short_description: [
      {
        id: 'sd-4',
        type: 'paragraph',
        text: '40mm custom-tuned dynamic drivers paired with hybrid -42dB active noise cancellation and multipoint Bluetooth 5.3 connectivity.',
      },
    ],
    details_description: [
      {
        id: 'dd-5',
        type: 'paragraph',
        text: 'Experience studio-grade clarity whether commuting, editing, or taking client calls. Memory foam protein-leather earcups form a gentle acoustic seal without clamping fatigue.',
      },
      {
        id: 'dd-6',
        type: 'list',
        style: 'bullet',
        items: [
          'USB-C fast charge: 10 minutes yields 5 hours playback',
          'Includes braided USB-C audio/charging cable & hard travel pouch',
          'Dual beamforming ENC microphones for crisp voice pickup',
        ],
      },
    ],
    colors: [
      { id: 'c6', name: 'Brushed Slate', hex: '#475569', stock: 22 },
      { id: 'c7', name: 'Silver Mist', hex: '#CBD5E1', stock: 8 },
    ],
    sizes: ['One Size'],
    stock_qty: 30,
    status: 'active',
    created_at: '2026-12-03T11:00:00Z',
    updated_at: '2026-12-06T12:10:00Z',
  },
  {
    id: 4,
    slug: 'veer-waxed-canvas-commuter-pack',
    name: 'Veer Waxed Canvas Commuter Pack 20L',
    brand_name: 'Veer Carry Goods',
    category: 'Bags & Travel',
    sku: 'APM-BAG-415',
    short_title: 'Water-repellent 16oz canvas · fits 16" laptop',
    regular_price: 4600,
    offer_price: null,
    images: [
      '/src/assets/images/product_backpack_canvas_1796795440364.jpg',
    ],
    short_description: [
      {
        id: 'sd-5',
        type: 'paragraph',
        text: 'Weather-resistant 16oz heavy cotton canvas with vegetable-tanned leather grab handles and suspended padded laptop compartment.',
      },
      {
        id: 'sd-6',
        type: 'list',
        style: 'bullet',
        items: [
          'Dedicated suspended 16-inch laptop sleeve',
          'YKK metal zippers with leather pulls',
          'Dual side stretch pockets for bottle or umbrella',
        ],
      },
    ],
    details_description: [
      {
        id: 'dd-7',
        type: 'list',
        style: 'bullet',
        items: [
          'Capacity: 20 Liters · Weight: 890g',
          'Dimensions: 45cm × 30cm × 15cm',
          'Breathable quilted mesh back panel with luggage pass-through strap',
        ],
      },
    ],
    colors: [
      { id: 'c8', name: 'Charcoal Canvas', hex: '#334155', stock: 19 },
      { id: 'c9', name: 'Olive Field', hex: '#4D5D53', stock: 11 },
    ],
    sizes: ['20L Standard', '26L Travel'],
    stock_qty: 30,
    status: 'active',
    created_at: '2026-12-04T08:40:00Z',
    updated_at: '2026-12-05T17:20:00Z',
  },
  {
    id: 5,
    slug: 'ambre-noir-eau-de-parfum-100ml',
    name: 'Ambre Noir Eau De Parfum',
    brand_name: 'Maison Aurelia',
    category: 'Fragrance & Grooming',
    sku: 'APM-FRG-501',
    short_title: 'Spiced cardamom, smoked amber & cedarwood',
    regular_price: 6500,
    offer_price: 5490,
    images: [
      '/src/assets/images/product_perfume_amber_1796795441053.jpg',
    ],
    short_description: [
      {
        id: 'sd-7',
        type: 'paragraph',
        text: 'Warm evening signature fragrance crafted with 22% French perfume oil concentration for 10+ hours skin longevity.',
      },
    ],
    details_description: [
      {
        id: 'dd-8',
        type: 'paragraph',
        text: 'Ambre Noir opens with crisp Calabrian bergamot and green cardamom before settling into a rich base of labdanum resin, dry cedarwood, and velvety amber.',
      },
      {
        id: 'dd-9',
        type: 'list',
        style: 'bullet',
        items: [
          'Top Notes: Bergamot, Black Cardamom, Pink Pepper',
          'Heart Notes: Smoked Amber, Labdanum, Incense',
          'Base Notes: Atlas Cedarwood, Tonka Bean, Vetiver',
        ],
      },
    ],
    colors: [
      { id: 'c10', name: 'Amber Reserve', hex: '#B45309', stock: 14 },
    ],
    sizes: ['50ml', '100ml'],
    stock_qty: 14,
    status: 'draft',
    created_at: '2026-12-05T09:10:00Z',
    updated_at: '2026-12-08T11:00:00Z',
  },
];
