export type ContentBlock =
  | {
      id: string;
      type: 'paragraph';
      text: string;
    }
  | {
      id: string;
      type: 'list';
      style: 'bullet' | 'numbered';
      items: string[];
    };

export interface ColorVariant {
  id: string;
  name: string;
  hex: string;
  stock?: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand_name: string;
  category: string;
  sku: string;
  short_title: string;
  regular_price: number;
  offer_price: number | null;
  images: string[];
  short_description: ContentBlock[];
  details_description: ContentBlock[];
  colors: ColorVariant[];
  sizes: string[];
  stock_qty: number;
  status: 'active' | 'draft';
  created_at: string;
  updated_at: string;
}

export type ProductPayload = Omit<Product, 'id' | 'slug' | 'created_at' | 'updated_at'>;

export interface HostingerConfig {
  siteName: string;
  domainUrl: string;
  apiBasePath: string;
  dbHost: string;
  dbName: string;
  dbUser: string;
  dbPass: string;
  adminUser: string;
  adminPass: string;
}
