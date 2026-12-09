import {
  Check,
  Code2,
  Copy,
  Database,
  Edit3,
  Eye,
  ImageIcon,
  LayoutGrid,
  List,
  Menu,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ApiExplorerView } from './components/ApiExplorerView';
import { HostingerBundleView } from './components/HostingerBundleView';
import { ProductFormView } from './components/ProductFormView';
import { ProductPreviewModal } from './components/ProductPreviewModal';
import type { HostingerConfig, Product, ProductPayload } from './types/product';
import { calculateDiscountPercent, formatBDT, summarizeBlocks } from './utils/descriptionRenderer';

type WorkspaceTab = 'products' | 'form' | 'api' | 'hostinger';

const DEFAULT_HOSTINGER_CONFIG: HostingerConfig = {
  siteName: 'A Plus Mart BD',
  domainUrl: 'https://aplusmartbd.com',
  apiBasePath: '',
  dbHost: 'localhost',
  dbName: 'u123456789_aplusmart',
  dbUser: 'u123456789_admin',
  dbPass: 'ChangeThisPassword#2026',
  adminUser: 'admin',
  adminPass: 'APlusMart@2026',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('products');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | 'all' | null>(null);

  const [hostingerConfig, setHostingerConfig] = useState<HostingerConfig>(() => {
    try {
      const saved = localStorage.getItem('apm_hostinger_cfg');
      return saved ? { ...DEFAULT_HOSTINGER_CONFIG, ...JSON.parse(saved) } : DEFAULT_HOSTINGER_CONFIG;
    } catch {
      return DEFAULT_HOSTINGER_CONFIG;
    }
  });

  const updateHostingerConfig = (next: HostingerConfig) => {
    setHostingerConfig(next);
    try {
      localStorage.setItem('apm_hostinger_cfg', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const fetchProducts = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/products?format=raw');
      if (!res.ok) throw new Error('Failed to load product catalog.');
      const data = await res.json();
      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand_name) set.add(p.brand_name);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (brandFilter !== 'all' && p.brand_name !== brandFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.brand_name} ${p.sku} ${p.short_title} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, statusFilter, brandFilter]);

  const activeCount = useMemo(
    () => products.filter((p) => p.status === 'active').length,
    [products]
  );
  const draftCount = products.length - activeCount;

  const hostingerBaseUrl = useMemo(() => {
    const clean = hostingerConfig.domainUrl.trim().replace(/\/+$/, '') || 'https://aplusmartbd.com';
    const withProto = clean.startsWith('http') ? clean : `https://${clean}`;
    const sub = hostingerConfig.apiBasePath.trim().replace(/^\/+|\/+$/g, '');
    return sub ? `${withProto}/${sub}` : withProto;
  }, [hostingerConfig.domainUrl, hostingerConfig.apiBasePath]);

  const handleSaveProduct = async (payload: ProductPayload, editId?: number) => {
    const url = editId ? `/api/products/${editId}` : '/api/products';
    const method = editId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to save product.');
    }

    await fetchProducts();
    setEditingProduct(null);
    setActiveTab('products');
    showToast(editId ? 'Product updated in catalog & API.' : 'New product published to API.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/products/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Delete failed.');
      }
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyApiUrl = (id: number | 'all') => {
    const url =
      id === 'all'
        ? `${window.location.origin}/api/products`
        : `${window.location.origin}/api/products/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    showToast('Live API link copied to clipboard.');
    setTimeout(() => setCopiedId(null), 1600);
  };

  const openCreateForm = () => {
    setEditingProduct(null);
    setActiveTab('form');
    setMobileNavOpen(false);
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setActiveTab('form');
    setMobileNavOpen(false);
  };

  const breadcrumbLabel =
    activeTab === 'products'
      ? 'Product Catalog'
      : activeTab === 'form'
      ? editingProduct
        ? 'Edit Product'
        : 'Upload Product'
      : activeTab === 'api'
      ? 'Live API Explorer'
      : 'Hostinger PHP & MySQL';

  const navItems: { id: WorkspaceTab; label: string; icon: typeof Package }[] = [
    { id: 'products', label: 'Product Catalog', icon: Package },
    { id: 'form', label: 'Upload Product', icon: Plus },
    { id: 'api', label: 'Live API Explorer', icon: Code2 },
    { id: 'hostinger', label: 'Hostinger PHP Bundle', icon: Database },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar (260px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[260px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setActiveTab('products');
                setMobileNavOpen(false);
              }}
              className="text-left focus:outline-none"
            >
              <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap block">
                A Plus Mart BD
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Admin Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'form' && activeTab !== 'form') {
                      setEditingProduct(null);
                    }
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500">Live JSON API Endpoint</p>
            <code className="block text-[11px] font-mono text-slate-800 truncate">
              /api/products
            </code>
            <button
              type="button"
              onClick={() => handleCopyApiUrl('all')}
              className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
            >
              {copiedId === 'all' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied API URL
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Products API
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-slate-400 px-1">
            Hostinger PHP 8 + MySQL Ready
          </p>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 whitespace-nowrap hidden sm:inline">A Plus Mart BD</span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
                <h1 className="font-semibold text-slate-900 truncate">{breadcrumbLabel}</h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activeTab !== 'form' ? (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" /> Upload Product
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('hostinger')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Database className="w-4 h-4" /> Hostinger PHP Files
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          {activeTab === 'products' && (
            <div className="space-y-6 max-w-6xl">
              {/* Top Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Products</p>
                  <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                    {products.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Active in Live API</p>
                  <p className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                    {activeCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Draft Items</p>
                  <p className="text-2xl font-bold tabular-nums text-slate-700 mt-1">
                    {draftCount}
                  </p>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        ['all', 'All'],
                        ['active', 'Active'],
                        ['draft', 'Draft'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStatusFilter(key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          statusFilter === key
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={brandFilter}
                    onChange={(e) => setBrandFilter(e.target.value)}
                    aria-label="Filter by brand"
                    className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
                  >
                    <option value="all">All Brands</option>
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search product, brand, SKU..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      aria-label="Table view"
                      className={`p-1.5 rounded-md ${
                        viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      className={`p-1.5 rounded-md ${
                        viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Error State */}
              {loadError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between">
                  <span>{loadError}</span>
                  <button
                    type="button"
                    onClick={fetchProducts}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeleton State */}
              {loading ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                /* Empty State */
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                  <Package className="w-9 h-9 text-slate-400 mx-auto" />
                  <h3 className="text-base font-bold text-slate-900">No products match your filter</h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Upload a new product with up to 10 images, pricing, variants, and rich descriptions or clear your active search filters.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    {(searchQuery || statusFilter !== 'all' || brandFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setStatusFilter('all');
                          setBrandFilter('all');
                        }}
                        className="px-4 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        Reset Filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                    >
                      + Upload First Product
                    </button>
                  </div>
                </div>
              ) : viewMode === 'table' ? (
                /* High-Density Table View */
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Product</th>
                          <th className="py-3 px-4">Brand</th>
                          <th className="py-3 px-4 text-right">Regular</th>
                          <th className="py-3 px-4 text-right">Offer</th>
                          <th className="py-3 px-4">Colors & Sizes</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredProducts.map((product) => {
                          const thumb = product.images[0] || '';
                          const discount = calculateDiscountPercent(
                            product.regular_price,
                            product.offer_price
                          );
                          return (
                            <tr key={product.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewProduct(product)}
                                    className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center"
                                  >
                                    {thumb ? (
                                      <img
                                        src={thumb}
                                        alt={product.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <ImageIcon className="w-4 h-4 text-slate-400" />
                                    )}
                                  </button>
                                  <div className="min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewProduct(product)}
                                      className="font-semibold text-slate-900 hover:underline text-left block truncate max-w-[260px]"
                                    >
                                      {product.name}
                                    </button>
                                    <p className="text-xs text-slate-500 tabular-nums mt-0.5 truncate max-w-[260px]">
                                      {product.images.length}/10 images · {product.sku}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                                {product.brand_name}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                {formatBDT(product.regular_price)}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                {product.offer_price ? (
                                  <div>
                                    <span className="font-semibold text-slate-900">
                                      {formatBDT(product.offer_price)}
                                    </span>
                                    {discount > 0 && (
                                      <span className="block text-[11px] text-emerald-700">
                                        -{discount}%
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="flex items-center -space-x-1">
                                    {product.colors.slice(0, 4).map((c, idx) => (
                                      <span
                                        key={c.id || idx}
                                        title={c.name}
                                        className="w-4 h-4 rounded-full border border-white ring-1 ring-slate-200"
                                        style={{ backgroundColor: c.hex }}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                                    {product.colors.length} colors · {product.sizes.length} sizes
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    product.status === 'active'
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {product.status === 'active' ? 'Active' : 'Draft'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewProduct(product)}
                                    title="Preview product"
                                    className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-100"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyApiUrl(product.id)}
                                    title="Copy API URL"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100"
                                  >
                                    {copiedId === product.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                    API
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditForm(product)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(product)}
                                    aria-label={`Delete ${product.name}`}
                                    className="p-1.5 text-red-600 border border-red-200 rounded-md hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* 3-Column Storefront Catalog Grid View */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => {
                    const thumb = product.images[0] || '';
                    const discount = calculateDiscountPercent(
                      product.regular_price,
                      product.offer_price
                    );
                    return (
                      <article
                        key={product.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(product)}
                          className="aspect-[4/3] w-full bg-slate-100 overflow-hidden flex items-center justify-center border-b border-slate-100"
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-slate-400">
                              <ImageIcon className="w-6 h-6" />
                              <span className="text-xs">No image</span>
                            </div>
                          )}
                        </button>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="font-medium text-slate-700">{product.brand_name}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{product.images.length}/10 imgs</span>
                              <span aria-hidden="true">·</span>
                              <span className={product.status === 'active' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                                {product.status === 'active' ? 'Active' : 'Draft'}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                              {product.name}
                            </h3>
                            <p className="text-xs text-slate-500 line-clamp-2">
                              {product.short_title || summarizeBlocks(product.short_description)}
                            </p>
                          </div>

                          <div className="space-y-3 pt-2 border-t border-slate-100">
                            <div className="flex items-baseline justify-between">
                              <div className="flex items-baseline gap-2">
                                {product.offer_price ? (
                                  <>
                                    <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                                      {formatBDT(product.offer_price)}
                                    </span>
                                    <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                                      {formatBDT(product.regular_price)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                                    {formatBDT(product.regular_price)}
                                  </span>
                                )}
                              </div>
                              {discount > 0 && (
                                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                                  Save {discount}%
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewProduct(product)}
                                className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditForm(product)}
                                className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(product)}
                                aria-label={`Delete ${product.name}`}
                                className="p-1.5 text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'form' && (
            <ProductFormView
              key={editingProduct ? `edit-${editingProduct.id}` : 'create-new'}
              initialProduct={editingProduct}
              onSave={handleSaveProduct}
              onCancel={() => {
                setEditingProduct(null);
                setActiveTab('products');
              }}
            />
          )}

          {activeTab === 'api' && (
            <ApiExplorerView
              products={products}
              hostingerConfig={hostingerConfig}
              onUpdateDomain={(domainUrl, apiBasePath) =>
                updateHostingerConfig({ ...hostingerConfig, domainUrl, apiBasePath })
              }
            />
          )}

          {activeTab === 'hostinger' && (
            <HostingerBundleView
              config={hostingerConfig}
              onChangeConfig={updateHostingerConfig}
            />
          )}
        </main>
      </div>

      {/* Product Storefront Preview Modal */}
      <ProductPreviewModal
        product={previewProduct}
        hostingerBaseUrl={hostingerBaseUrl}
        onClose={() => setPreviewProduct(null)}
        onEdit={openEditForm}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm product deletion"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Delete Product</h3>
              <p className="text-sm text-slate-600 mt-1.5">
                Are you sure you want to delete <strong className="text-slate-900">{deleteTarget.name}</strong>? It will immediately be removed from your product list and API responses.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
