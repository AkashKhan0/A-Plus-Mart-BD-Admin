import { Check, Copy, ExternalLink, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HostingerConfig, Product } from '../types/product';

interface ApiExplorerViewProps {
  products: Product[];
  hostingerConfig: HostingerConfig;
  onUpdateDomain: (domainUrl: string, apiBasePath: string) => void;
}

export function ApiExplorerView({
  products,
  hostingerConfig,
  onUpdateDomain,
}: ApiExplorerViewProps) {
  const [selectedEndpoint, setSelectedEndpoint] = useState<'all' | 'active' | 'single' | 'search'>('active');
  const [singleId, setSingleId] = useState<string>(products[0] ? String(products[0].id) : '1');
  const [searchTerm, setSearchTerm] = useState('watch');
  const [responseJson, setResponseJson] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<'fetch' | 'react' | 'php'>('fetch');

  const baseHost = hostingerConfig.domainUrl.trim().replace(/\/+$/, '') || 'https://aplusmartbd.com';
  const normalizedHost = baseHost.startsWith('http') ? baseHost : `https://${baseHost}`;
  const sub = hostingerConfig.apiBasePath.trim().replace(/^\/+|\/+$/g, '');
  const liveHostingerPrefix = sub ? `${normalizedHost}/${sub}` : normalizedHost;

  const getLocalPath = () => {
    if (selectedEndpoint === 'all') return '/api/products?status=all';
    if (selectedEndpoint === 'active') return '/api/products?status=active';
    if (selectedEndpoint === 'single') return `/api/products/${singleId || '1'}`;
    return `/api/products?status=active&search=${encodeURIComponent(searchTerm)}`;
  };

  const localPath = getLocalPath();
  const previewFullUrl = `${window.location.origin}${localPath}`;
  const hostingerFullUrl = `${liveHostingerPrefix}${localPath}`;

  const runTest = async (pathOverride?: string) => {
    const target = pathOverride || localPath;
    setLoading(true);
    try {
      const res = await fetch(target);
      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
    } catch (err) {
      setResponseJson(
        JSON.stringify({ success: false, error: err instanceof Error ? err.message : 'Request failed' }, null, 2)
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEndpoint, singleId]);

  const copyText = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const snippetFetch = `// Fetch all active products from A Plus Mart BD API
const response = await fetch('${liveHostingerPrefix}/api/products?status=active');
const data = await response.json();

if (data.success) {
  data.products.forEach((product) => {
    console.log(product.name, product.offer_price ?? product.regular_price);
    console.log('Images (up to 10):', product.images);
    console.log('HTML short desc:', product.short_description.html);
    console.log('Structured blocks:', product.details_description.blocks);
  });
}`;

  const snippetReact = `import { useEffect, useState } from 'react';

export function APlusMartCatalog() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetch('${liveHostingerPrefix}/api/products?status=active')
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []));
  }, []);

  return (
    <div className="grid grid-cols-3 gap-6">
      {products.map((p) => (
        <article key={p.id}>
          <img src={p.images[0]} alt={p.name} />
          <h3>{p.name}</h3>
          <p>{p.brand_name} · ৳{p.offer_price ?? p.regular_price}</p>
        </article>
      ))}
    </div>
  );
}`;

  const snippetPhp = `<?php
// Fetch A Plus Mart BD products from another PHP site
$apiUrl = '${liveHostingerPrefix}/api/products?status=active';
$json = file_get_contents($apiUrl);
$data = json_decode($json, true);

foreach ($data['products'] ?? [] as $product) {
    echo '<h2>' . htmlspecialchars($product['name']) . '</h2>';
    echo $product['short_description']['html'];
}`;

  const activeSnippet =
    codeTab === 'fetch' ? snippetFetch : codeTab === 'react' ? snippetReact : snippetPhp;

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Live JSON API Explorer</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Test live API responses from your uploaded products and copy ready-to-use Hostinger endpoints.
        </p>
      </div>

      {/* Domain URL Customizer */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Your Hostinger Domain URL
          </label>
          <input
            type="text"
            value={hostingerConfig.domainUrl}
            onChange={(e) => onUpdateDomain(e.target.value, hostingerConfig.apiBasePath)}
            placeholder="https://aplusmartbd.com"
            className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Subfolder (Optional)
          </label>
          <input
            type="text"
            value={hostingerConfig.apiBasePath}
            onChange={(e) => onUpdateDomain(hostingerConfig.domainUrl, e.target.value)}
            placeholder="blank or e.g. api-admin"
            className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
          <p className="text-[11px] font-medium text-slate-500">Generated Hostinger Live Endpoint</p>
          <p className="text-xs font-mono text-slate-900 truncate mt-0.5">{liveHostingerPrefix}/api/products</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Endpoint Controls + Live Response */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    ['active', 'Active Products'],
                    ['all', 'All Status'],
                    ['single', 'Single Product'],
                    ['search', 'Search'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedEndpoint(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedEndpoint === key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => runTest()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {loading ? 'Fetching...' : 'Test Endpoint'}
              </button>
            </div>

            {selectedEndpoint === 'single' && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600 shrink-0">Product:</label>
                <select
                  value={singleId}
                  onChange={(e) => setSingleId(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} — {p.name} ({p.brand_name})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedEndpoint === 'search' && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search keyword..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => runTest()}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg"
                >
                  Query
                </button>
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-500 block">Hostinger Production URL</span>
                  <code className="text-xs font-mono text-slate-900 break-all">{hostingerFullUrl}</code>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('hostinger', hostingerFullUrl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-slate-200 bg-white rounded-md hover:bg-slate-50 shrink-0"
                >
                  {copiedKey === 'hostinger' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Copy
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-500 block">Live Preview URL (Active Now)</span>
                  <code className="text-xs font-mono text-slate-700 break-all">{previewFullUrl}</code>
                </div>
                <a
                  href={localPath}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-slate-200 bg-white rounded-md hover:bg-slate-50 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </a>
              </div>
            </div>
          </div>

          <div className="bg-[#0F172A] text-slate-100 p-4 overflow-auto max-h-[520px] text-xs font-mono leading-relaxed">
            <pre>{responseJson || '// Click "Test Endpoint" to inspect live JSON'}</pre>
          </div>
        </div>

        {/* Right: Consumer Code Snippets */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  ['fetch', 'JavaScript'],
                  ['react', 'React / Next'],
                  ['php', 'PHP cURL'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCodeTab(k)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    codeTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => copyText('snippet', activeSnippet)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              {copiedKey === 'snippet' ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              Copy Snippet
            </button>
          </div>

          <div className="bg-[#0F172A] text-slate-100 p-4 overflow-auto flex-1 text-xs font-mono leading-relaxed">
            <pre>{activeSnippet}</pre>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-900">API Query Parameters Supported</p>
            <p><code className="font-mono text-slate-800">?status=active|draft|all</code> — Filter visibility</p>
            <p><code className="font-mono text-slate-800">?brand=Brand+Name</code> — Filter by brand</p>
            <p><code className="font-mono text-slate-800">?category=Footwear</code> — Filter by category</p>
            <p><code className="font-mono text-slate-800">?search=keyword</code> — Search name, brand, or SKU</p>
          </div>
        </div>
      </div>
    </div>
  );
}
