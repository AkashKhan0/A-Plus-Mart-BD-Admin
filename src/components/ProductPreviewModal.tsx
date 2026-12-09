import { Check, Copy, ImageIcon, X } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types/product';
import { calculateDiscountPercent, formatBDT } from '../utils/descriptionRenderer';
import { ContentBlockRenderer } from './ContentBlockRenderer';

interface ProductPreviewModalProps {
  product: Product | null;
  hostingerBaseUrl: string;
  onClose: () => void;
  onEdit: (product: Product) => void;
}

export function ProductPreviewModal({
  product,
  hostingerBaseUrl,
  onClose,
  onEdit,
}: ProductPreviewModalProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!product) return null;

  const images = product.images;
  const activeImage = images[selectedImageIdx] || images[0] || '';
  const discount = calculateDiscountPercent(product.regular_price, product.offer_price);
  const liveLocalApi = `${window.location.origin}/api/products/${product.id}`;
  const hostingerApi = `${hostingerBaseUrl.replace(/\/+$/, '')}/api/products/${product.id}`;

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${product.name}`}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 truncate">
              {product.brand_name} · {product.category} · {product.sku}
            </p>
            <h2 className="text-lg font-bold text-slate-900 truncate">{product.name}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(liveLocalApi)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied API URL' : 'Copy Live API URL'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
            >
              Edit Product
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left: Gallery up to 10 images */}
          <div className="md:col-span-6 space-y-3">
            <div className="aspect-[4/3] w-full bg-slate-100 border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <ImageIcon className="w-8 h-8" />
                  <span className="text-xs">No product image uploaded</span>
                </div>
              )}
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`aspect-square rounded-lg overflow-hidden border transition-all ${
                      selectedImageIdx === idx
                        ? 'border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500 tabular-nums">
              Gallery: {images.length} / 10 images stored
            </p>
          </div>

          {/* Right: Storefront Purchase Module + Flexible Content */}
          <div className="md:col-span-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{product.brand_name}</span>
                <span aria-hidden="true">·</span>
                <span className={product.status === 'active' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                  {product.status === 'active' ? 'Live in API' : 'Draft'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.stock_qty} in stock</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{product.name}</h3>
              {product.short_title && (
                <p className="text-sm text-slate-600 mt-1">{product.short_title}</p>
              )}
            </div>

            <div className="flex items-baseline gap-3 pb-4 border-b border-slate-200">
              {product.offer_price && product.offer_price < product.regular_price ? (
                <>
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {formatBDT(product.offer_price)}
                  </span>
                  <span className="text-base font-mono tabular-nums text-slate-400 line-through">
                    {formatBDT(product.regular_price)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">
                    Save {discount}%
                  </span>
                </>
              ) : (
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatBDT(product.regular_price)}
                </span>
              )}
            </div>

            {product.colors.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600">
                  Color: <span className="text-slate-900">{product.colors[selectedColorIdx]?.name}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {product.colors.map((c, idx) => (
                    <button
                      key={c.id || idx}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border rounded-lg transition-colors ${
                        selectedColorIdx === idx
                          ? 'border-slate-900 bg-slate-50 text-slate-900 font-medium'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.sizes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600">Available Sizes</p>
                <div className="flex flex-wrap items-center gap-2">
                  {product.sizes.map((sz) => {
                    const active = (selectedSize || product.sizes[0]) === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-1.5 text-xs font-mono border rounded-lg transition-colors ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2 space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Short Description</h4>
                <ContentBlockRenderer blocks={product.short_description} compact />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Details Description</h4>
                <ContentBlockRenderer blocks={product.details_description} />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-1">Hostinger Endpoint Preview</p>
              <code className="block text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-all">
                {hostingerApi}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
