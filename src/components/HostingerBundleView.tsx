import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { HostingerConfig } from '../types/product';
import { generateHostingerBundle } from '../utils/phpMysqlTemplates';

interface HostingerBundleViewProps {
  config: HostingerConfig;
  onChangeConfig: (next: HostingerConfig) => void;
}

export function HostingerBundleView({ config, onChangeConfig }: HostingerBundleViewProps) {
  const files = useMemo(() => generateHostingerBundle(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0];

  const handleCopyFile = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    setTimeout(() => setCopiedPath(null), 1600);
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      for (const file of files) {
        zip.file(file.path, file.content);
      }
      zip.file('uploads/products/.gitkeep', '');
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aplusmartbd-hostinger-php-mysql.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const updateField = (key: keyof HostingerConfig, value: string) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const cleanDomain = config.domainUrl.trim().replace(/\/+$/, '') || 'https://aplusmartbd.com';
  const normalizedDomain = cleanDomain.startsWith('http') ? cleanDomain : `https://${cleanDomain}`;
  const sub = config.apiBasePath.trim().replace(/^\/+|\/+$/g, '');
  const liveRoot = sub ? `${normalizedDomain}/${sub}` : normalizedDomain;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Hostinger PHP & MySQL Deployment Package</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Enter your Hostinger MySQL credentials & domain below, then download the complete ready-to-upload PHP + MySQL bundle.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          {downloading ? 'Building ZIP...' : 'Download Hostinger ZIP'}
        </button>
      </div>

      {/* Hostinger Setup Steps */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          {
            step: '01. Create MySQL DB',
            detail: 'In Hostinger hPanel -> Databases, create your MySQL database & user.',
          },
          {
            step: '02. Import database.sql',
            detail: 'Open phpMyAdmin in hPanel and import database.sql to create tables.',
          },
          {
            step: '03. Upload ZIP to public_html',
            detail: 'Upload and extract the downloaded ZIP inside public_html (or subfolder).',
          },
          {
            step: '04. Go Live Immediately',
            detail: `Admin at ${liveRoot}/admin/login.php & API at ${liveRoot}/api/products`,
          },
        ].map((item) => (
          <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-slate-900">{item.step}</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed break-words">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Credentials Configurator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">Hostinger Configuration (Auto-Injected into config.php & .htaccess)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Domain URL</label>
            <input
              type="text"
              value={config.domainUrl}
              onChange={(e) => updateField('domainUrl', e.target.value)}
              placeholder="https://aplusmartbd.com"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subfolder (Optional)</label>
            <input
              type="text"
              value={config.apiBasePath}
              onChange={(e) => updateField('apiBasePath', e.target.value)}
              placeholder="leave blank for root"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">MySQL Host</label>
            <input
              type="text"
              value={config.dbHost}
              onChange={(e) => updateField('dbHost', e.target.value)}
              placeholder="localhost"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">MySQL Database Name</label>
            <input
              type="text"
              value={config.dbName}
              onChange={(e) => updateField('dbName', e.target.value)}
              placeholder="u123456789_aplusmart"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">MySQL Username</label>
            <input
              type="text"
              value={config.dbUser}
              onChange={(e) => updateField('dbUser', e.target.value)}
              placeholder="u123456789_admin"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">MySQL Password</label>
            <input
              type="text"
              value={config.dbPass}
              onChange={(e) => updateField('dbPass', e.target.value)}
              placeholder="Your DB password"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Admin Username</label>
            <input
              type="text"
              value={config.adminUser}
              onChange={(e) => updateField('adminUser', e.target.value)}
              placeholder="admin"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Admin Password</label>
            <input
              type="text"
              value={config.adminPass}
              onChange={(e) => updateField('adminPass', e.target.value)}
              placeholder="APlusMart@2026"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* Code Browser */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-3 space-y-1">
          <div className="flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-slate-500">
            <FolderTree className="w-3.5 h-3.5" />
            <span>Hostinger Bundle Files ({files.length})</span>
          </div>
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{file.path}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
            <div>
              <h4 className="text-sm font-mono font-semibold text-slate-900">{activeFile.path}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{activeFile.description}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedPath === activeFile.path ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedPath === activeFile.path ? 'Copied File' : 'Copy Code'}
            </button>
          </div>
          <div className="flex-1 bg-[#0F172A] text-slate-100 p-5 overflow-auto max-h-[520px] text-xs font-mono leading-relaxed">
            <pre>{activeFile.content}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
