import { ArrowLeft, ArrowRight, ImagePlus, Link2, Plus, Star, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { ColorVariant, ContentBlock, Product, ProductPayload } from '../types/product';
import { calculateDiscountPercent } from '../utils/descriptionRenderer';
import { ContentBlockEditor } from './ContentBlockEditor';

interface ProductFormViewProps {
  initialProduct: Product | null;
  onSave: (payload: ProductPayload, editId?: number) => Promise<void>;
  onCancel: () => void;
}

const PRESET_SIZES = [
  'XS', 'S', 'M', 'L', 'XL', 'XXL',
  '38', '39', '40', '41', '42', '43', '44',
  '50ml', '100ml', 'One Size',
];

const SUGGESTED_CATEGORIES = [
  'Watches & Accessories',
  'Footwear',
  'Electronics & Audio',
  'Bags & Travel',
  'Fragrance & Grooming',
  'Men Fashion',
  'Women Fashion',
  'Home & Living',
];

export function ProductFormView({ initialProduct, onSave, onCancel }: ProductFormViewProps) {
  const isEdit = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [brandName, setBrandName] = useState(initialProduct?.brand_name ?? '');
  const [category, setCategory] = useState(initialProduct?.category ?? 'Watches & Accessories');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [shortTitle, setShortTitle] = useState(initialProduct?.short_title ?? '');
  const [regularPrice, setRegularPrice] = useState(
    initialProduct ? String(initialProduct.regular_price) : ''
  );
  const [offerPrice, setOfferPrice] = useState(
    initialProduct?.offer_price !== null && initialProduct?.offer_price !== undefined
      ? String(initialProduct.offer_price)
      : ''
  );
  const [stockQty, setStockQty] = useState(initialProduct ? String(initialProduct.stock_qty) : '25');
  const [status, setStatus] = useState<'active' | 'draft'>(initialProduct?.status ?? 'active');

  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);

  const [shortDescription, setShortDescription] = useState<ContentBlock[]>(
    initialProduct?.short_description ?? [
      { id: 'sd-init', type: 'paragraph', text: '' },
    ]
  );
  const [detailsDescription, setDetailsDescription] = useState<ContentBlock[]>(
    initialProduct?.details_description ?? [
      { id: 'dd-init', type: 'paragraph', text: '' },
    ]
  );

  const [colors, setColors] = useState<ColorVariant[]>(
    initialProduct?.colors ?? [{ id: 'clr-1', name: 'Classic Black', hex: '#0F172A', stock: 15 }]
  );
  const [sizes, setSizes] = useState<string[]>(initialProduct?.sizes ?? []);
  const [customSizeInput, setCustomSizeInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const regularNum = Number(regularPrice) || 0;
  const offerNum = offerPrice.trim() !== '' ? Number(offerPrice) : null;
  const discount = calculateDiscountPercent(regularNum, offerNum);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = 10 - images.length;
    if (remaining <= 0) {
      setError('Maximum 10 images allowed per product.');
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    setUploadingImages(true);
    setError('');

    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read file.'));
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        const data = await res.json();
        if (data.success && data.url) {
          uploadedUrls.push(data.url);
        } else {
          setError(data.message || 'Image upload failed.');
        }
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
      }
    } catch {
      setError('Failed to upload one or more images.');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 10) {
      setError('Maximum 10 images allowed per product.');
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setError('');
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setImages(copy);
  };

  const makePrimaryImage = (index: number) => {
    if (index === 0) return;
    const copy = [...images];
    const [item] = copy.splice(index, 1);
    copy.unshift(item);
    setImages(copy);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const addColor = () => {
    setColors((prev) => [
      ...prev,
      {
        id: `clr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: '',
        hex: '#334155',
        stock: 10,
      },
    ]);
  };

  const updateColor = (idx: number, patch: Partial<ColorVariant>) => {
    setColors((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeColor = (idx: number) => {
    setColors((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleSize = (sz: string) => {
    setSizes((prev) => (prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]));
  };

  const addCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (!trimmed) return;
    if (!sizes.includes(trimmed)) {
      setSizes((prev) => [...prev, trimmed]);
    }
    setCustomSizeInput('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !brandName.trim()) {
      setError('Product Name and Brand Name are required.');
      return;
    }
    if (regularNum <= 0) {
      setError('Regular Price must be greater than 0.');
      return;
    }
    if (offerNum !== null && offerNum >= regularNum) {
      setError('Offer Price must be lower than Regular Price (or leave blank).');
      return;
    }

    setSaving(true);
    try {
      const cleanColors = colors.filter((c) => c.name.trim().length > 0);
      await onSave(
        {
          name: name.trim(),
          brand_name: brandName.trim(),
          category: category.trim() || 'General',
          sku: sku.trim() || `APM-${Date.now().toString().slice(-4)}`,
          short_title: shortTitle.trim(),
          regular_price: regularNum,
          offer_price: offerNum && offerNum > 0 ? offerNum : null,
          images: images.slice(0, 10),
          short_description: shortDescription,
          details_description: detailsDescription,
          colors: cleanColors,
          sizes,
          stock_qty: Number(stockQty) || 0,
          status,
        },
        initialProduct?.id
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to List
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEdit ? `Edit: ${initialProduct?.name}` : 'Upload New Product'}
            </h2>
            <p className="text-xs text-slate-500">
              Changes immediately update your live JSON API endpoint.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Product'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Section 1: Basic Info & Pricing */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">01. Product Identity & Pricing</h3>
          <span className="text-xs text-slate-500">Required fields marked *</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Product Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aeterna Stealth Chronograph Watch"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Brand Name *</label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Aeterna Horology"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Short Title</label>
            <input
              type="text"
              value={shortTitle}
              onChange={(e) => setShortTitle(e.target.value)}
              placeholder="e.g. Sapphire crystal · 42mm matte PVD steel case"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Regular Price (BDT ৳) *</label>
            <input
              type="number"
              required
              min="1"
              step="any"
              value={regularPrice}
              onChange={(e) => setRegularPrice(e.target.value)}
              placeholder="14500"
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700">Offer Price (BDT ৳)</label>
              {discount > 0 && (
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {discount}% discount applied
                </span>
              )}
            </div>
            <input
              type="number"
              min="0"
              step="any"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              placeholder="Optional discounted price"
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
            <input
              type="text"
              list="apm-categories"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <datalist id="apm-categories">
              {SUGGESTED_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="APM-101"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Total Stock</label>
              <input
                type="number"
                min="0"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">API Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value === 'draft' ? 'draft' : 'active')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Multiple Images (Up to 10) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">02. Product Images (Up to 10)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload multiple images from your computer or add external image URLs. Image #1 is the cover image.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
            {images.length} / 10 images
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label
            className={`flex items-center justify-center gap-2.5 px-4 py-3.5 border border-dashed rounded-xl cursor-pointer transition-colors ${
              images.length >= 10
                ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                : 'border-slate-300 hover:border-slate-900 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span className="text-sm font-medium">
              {uploadingImages ? 'Uploading...' : 'Select Multiple Images (JPG, PNG, WebP)'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={images.length >= 10 || uploadingImages}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddImageUrl();
                  }
                }}
                disabled={images.length >= 10}
                placeholder="Or paste image URL (https://...)"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={handleAddImageUrl}
              disabled={images.length >= 10 || !imageUrlInput.trim()}
              className="px-4 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Add URL
            </button>
          </div>
        </div>

        {images.length === 0 ? (
          <div className="py-8 bg-slate-50 border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-2">
            <ImagePlus className="w-7 h-7" />
            <p className="text-xs">No images added yet. You can upload up to 10 gallery photos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {images.map((img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="border border-slate-200 rounded-lg p-2 bg-slate-50 space-y-2"
              >
                <div className="relative aspect-[4/3] rounded overflow-hidden bg-white border border-slate-200">
                  <img
                    src={img}
                    alt={`Product gallery ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[11px] font-mono bg-slate-900/80 text-white rounded">
                    #{idx + 1}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      disabled={idx === 0}
                      title="Move left"
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      disabled={idx === images.length - 1}
                      title="Move right"
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => makePrimaryImage(idx)}
                        title="Set as Cover #1"
                        className="p-1 text-amber-600 hover:text-amber-700 rounded"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    title="Remove image"
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Flexible Short & Details Descriptions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">03. Short & Details Description Builder</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Supports paragraph-only, bullet/numbered list-only, or any combination of both. The API outputs both structured JSON blocks and ready HTML.
          </p>
        </div>

        <ContentBlockEditor
          label="Short Description"
          helperText="Displayed near the price & add-to-cart area (paragraph, list, or both)."
          blocks={shortDescription}
          onChange={setShortDescription}
        />

        <hr className="border-slate-200" />

        <ContentBlockEditor
          label="Details Description"
          helperText="Full product overview, materials, specifications, and care notes."
          blocks={detailsDescription}
          onChange={setDetailsDescription}
        />
      </section>

      {/* Section 4: Color Variants & Sizes */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">04. Color Variants & Sizes</h3>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-900">Color Variants</label>
            <button
              type="button"
              onClick={addColor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Add Color
            </button>
          </div>

          {colors.length === 0 ? (
            <p className="text-xs text-slate-500">No color variants added.</p>
          ) : (
            <div className="space-y-2">
              {colors.map((color, idx) => (
                <div key={color.id || idx} className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="color"
                    value={color.hex}
                    onChange={(e) => updateColor(idx, { hex: e.target.value })}
                    aria-label="Color hex swatch"
                    className="w-10 h-9 border border-slate-200 rounded-lg cursor-pointer bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={color.name}
                    onChange={(e) => updateColor(idx, { name: e.target.value })}
                    placeholder="Color name (e.g. Matte Obsidian)"
                    className="flex-1 min-w-[180px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <input
                    type="text"
                    value={color.hex}
                    onChange={(e) => updateColor(idx, { hex: e.target.value })}
                    className="w-24 px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                  <input
                    type="number"
                    min="0"
                    value={color.stock ?? 0}
                    onChange={(e) => updateColor(idx, { stock: Number(e.target.value) || 0 })}
                    placeholder="Stock"
                    className="w-24 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeColor(idx)}
                    aria-label="Remove color"
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <hr className="border-slate-200" />

        <div className="space-y-3">
          <label className="block text-sm font-semibold text-slate-900">Sizes</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_SIZES.map((sz) => {
              const selected = sizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors ${
                    selected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>

          {sizes.filter((s) => !PRESET_SIZES.includes(s)).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {sizes
                .filter((s) => !PRESET_SIZES.includes(s))
                .map((customSz) => (
                  <button
                    key={customSz}
                    type="button"
                    onClick={() => toggleSize(customSz)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-slate-900 text-white rounded-lg"
                  >
                    {customSz} ×
                  </button>
                ))}
            </div>
          )}

          <div className="flex items-center gap-2 max-w-sm pt-1">
            <input
              type="text"
              value={customSizeInput}
              onChange={(e) => setCustomSizeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSize();
                }
              }}
              placeholder="Add custom size (e.g. 250ml, 3XL)"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="button"
              onClick={addCustomSize}
              className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              Add Size
            </button>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg"
        >
          {saving ? 'Saving...' : isEdit ? 'Save Product Changes' : 'Publish Product'}
        </button>
      </div>
    </form>
  );
}
