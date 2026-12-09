import type { HostingerConfig } from '../types/product';

export interface GeneratedPhpFile {
  path: string;
  title: string;
  language: 'sql' | 'php' | 'apache' | 'text';
  description: string;
  content: string;
}

function cleanDomainUrl(domainUrl: string): string {
  const trimmed = domainUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return 'https://aplusmartbd.com';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function generateHostingerBundle(cfg: HostingerConfig): GeneratedPhpFile[] {
  const baseUrl = cleanDomainUrl(cfg.domainUrl);
  const subPath = cfg.apiBasePath.trim().replace(/^\/+|\/+$/g, '');
  const fullBase = subPath ? `${baseUrl}/${subPath}` : baseUrl;
  const dbHost = cfg.dbHost.trim() || 'localhost';
  const dbName = cfg.dbName.trim() || 'u123456789_aplusmart';
  const dbUser = cfg.dbUser.trim() || 'u123456789_admin';
  const dbPass = cfg.dbPass || 'CHANGE_THIS_DB_PASSWORD';
  const adminUser = cfg.adminUser.trim() || 'admin';
  const adminPass = cfg.adminPass.trim() || 'APlusMart@2026';

  const databaseSql = `-- ============================================================================
-- A Plus Mart BD — MySQL Database Schema (Hostinger phpMyAdmin Ready)
-- Engine: InnoDB / UTF8MB4
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS \`admins\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`username\` VARCHAR(80) NOT NULL UNIQUE,
  \`password_hash\` VARCHAR(255) NOT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`products\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`slug\` VARCHAR(220) NOT NULL UNIQUE,
  \`name\` VARCHAR(255) NOT NULL,
  \`brand_name\` VARCHAR(150) NOT NULL,
  \`category\` VARCHAR(120) NOT NULL DEFAULT 'General',
  \`sku\` VARCHAR(100) NOT NULL DEFAULT '',
  \`short_title\` VARCHAR(255) NOT NULL DEFAULT '',
  \`regular_price\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`offer_price\` DECIMAL(12,2) NULL DEFAULT NULL,
  \`short_description_json\` LONGTEXT NOT NULL,
  \`details_description_json\` LONGTEXT NOT NULL,
  \`colors_json\` TEXT NOT NULL,
  \`sizes_json\` TEXT NOT NULL,
  \`stock_qty\` INT NOT NULL DEFAULT 0,
  \`status\` ENUM('active', 'draft') NOT NULL DEFAULT 'active',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_brand\` (\`brand_name\`),
  INDEX \`idx_category\` (\`category\`),
  INDEX \`idx_status\` (\`status\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`product_images\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`product_id\` INT UNSIGNED NOT NULL,
  \`image_path\` VARCHAR(500) NOT NULL,
  \`sort_order\` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_product_order\` (\`product_id\`, \`sort_order\`),
  CONSTRAINT \`fk_product_images_product\`
    FOREIGN KEY (\`product_id\`) REFERENCES \`products\` (\`id\`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample Product so your API returns live JSON right after import
INSERT INTO \`products\` (
  \`slug\`, \`name\`, \`brand_name\`, \`category\`, \`sku\`, \`short_title\`,
  \`regular_price\`, \`offer_price\`, \`short_description_json\`, \`details_description_json\`,
  \`colors_json\`, \`sizes_json\`, \`stock_qty\`, \`status\`
) VALUES (
  'aeterna-stealth-chronograph-watch',
  'Aeterna Stealth Chronograph Watch',
  'Aeterna Horology',
  'Watches & Accessories',
  'APM-WCH-104',
  'Sapphire crystal · 42mm matte PVD steel case',
  14500.00,
  11800.00,
  '[{"id":"sd-1","type":"paragraph","text":"Engineered with a bead-blasted 316L stainless steel case and precision quartz chronograph movement."},{"id":"sd-2","type":"list","style":"bullet","items":["Scratch-resistant sapphire crystal","Quick-release leather strap","5 ATM water resistance"]}]',
  '[{"id":"dd-1","type":"paragraph","text":"Built for everyday accuracy and minimal wrist presence with recessed chronograph sub-dials."},{"id":"dd-2","type":"list","style":"numbered","items":["Case Diameter: 42mm","Movement: Miyota 6S21 Chronograph","Warranty: 2 Years Official"]}]',
  '[{"name":"Matte Obsidian","hex":"#1E293B","stock":18},{"name":"Slate Titanium","hex":"#64748B","stock":12}]',
  '["40mm","42mm"]',
  30,
  'active'
);

SET FOREIGN_KEY_CHECKS = 1;
`;

  const configPhp = `<?php
// ============================================================================
// A Plus Mart BD — Core Configuration & Helpers
// Upload to Hostinger: ${fullBase}/config.php
// ============================================================================

declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('SITE_NAME', 'A Plus Mart BD');
define('BASE_URL', '${fullBase}');

// Hostinger MySQL Credentials
define('DB_HOST', '${dbHost}');
define('DB_NAME', '${dbName}');
define('DB_USER', '${dbUser}');
define('DB_PASS', '${dbPass}');

// Initial Admin Credentials (used if admins table is empty)
define('DEFAULT_ADMIN_USER', '${adminUser}');
define('DEFAULT_ADMIN_PASS', '${adminPass}');

define('MAX_PRODUCT_IMAGES', 10);
define('UPLOAD_DIR', __DIR__ . '/uploads/products/');
define('UPLOAD_URL_PREFIX', BASE_URL . '/uploads/products/');

function getPDO(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    return $pdo;
}

function sendJson(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9\\s-]/', '', $text) ?? '';
    $text = preg_replace('/[\\s-]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    return $text !== '' ? $text : 'product-' . time();
}

function uniqueSlug(PDO $pdo, string $name, ?int $ignoreId = null): string
{
    $base = slugify($name);
    $slug = $base;
    $counter = 2;

    while (true) {
        if ($ignoreId !== null) {
            $stmt = $pdo->prepare('SELECT id FROM products WHERE slug = ? AND id != ? LIMIT 1');
            $stmt->execute([$slug, $ignoreId]);
        } else {
            $stmt = $pdo->prepare('SELECT id FROM products WHERE slug = ? LIMIT 1');
            $stmt->execute([$slug]);
        }
        if (!$stmt->fetch()) {
            return $slug;
        }
        $slug = $base . '-' . $counter;
        $counter++;
    }
}

function resolveImageUrl(string $path): string
{
    if (preg_match('/^https?:\\/\\//i', $path)) {
        return $path;
    }
    return rtrim(BASE_URL, '/') . '/' . ltrim($path, '/');
}

function blocksToHtml(array $blocks): string
{
    $out = [];
    foreach ($blocks as $block) {
        if (!is_array($block) || empty($block['type'])) {
            continue;
        }
        if ($block['type'] === 'paragraph') {
            $text = trim((string) ($block['text'] ?? ''));
            if ($text !== '') {
                $out[] = '<p>' . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . '</p>';
            }
        } elseif ($block['type'] === 'list') {
            $items = is_array($block['items'] ?? null) ? $block['items'] : [];
            $lis = [];
            foreach ($items as $item) {
                $clean = trim((string) $item);
                if ($clean !== '') {
                    $lis[] = '<li>' . htmlspecialchars($clean, ENT_QUOTES, 'UTF-8') . '</li>';
                }
            }
            if ($lis !== []) {
                $tag = (($block['style'] ?? 'bullet') === 'numbered') ? 'ol' : 'ul';
                $out[] = '<' . $tag . '>' . implode('', $lis) . '</' . $tag . '>';
            }
        }
    }
    return implode("\\n", $out);
}

function formatProductForApi(array $row, array $imagePaths): array
{
    $regularPrice = (float) $row['regular_price'];
    $offerPrice = $row['offer_price'] !== null ? (float) $row['offer_price'] : null;
    $discountPercent = ($offerPrice !== null && $offerPrice > 0 && $offerPrice < $regularPrice && $regularPrice > 0)
        ? (int) round((($regularPrice - $offerPrice) / $regularPrice) * 100)
        : 0;

    $shortBlocks = json_decode((string) $row['short_description_json'], true);
    $detailsBlocks = json_decode((string) $row['details_description_json'], true);
    $colors = json_decode((string) $row['colors_json'], true);
    $sizes = json_decode((string) $row['sizes_json'], true);

    $shortBlocks = is_array($shortBlocks) ? $shortBlocks : [];
    $detailsBlocks = is_array($detailsBlocks) ? $detailsBlocks : [];

    return [
        'id' => (int) $row['id'],
        'slug' => $row['slug'],
        'name' => $row['name'],
        'brand_name' => $row['brand_name'],
        'category' => $row['category'],
        'sku' => $row['sku'],
        'short_title' => $row['short_title'],
        'regular_price' => $regularPrice,
        'offer_price' => $offerPrice,
        'discount_percent' => $discountPercent,
        'currency' => 'BDT',
        'images' => array_map('resolveImageUrl', array_slice($imagePaths, 0, MAX_PRODUCT_IMAGES)),
        'short_description' => [
            'blocks' => $shortBlocks,
            'html' => blocksToHtml($shortBlocks),
        ],
        'details_description' => [
            'blocks' => $detailsBlocks,
            'html' => blocksToHtml($detailsBlocks),
        ],
        'colors' => is_array($colors) ? $colors : [],
        'sizes' => is_array($sizes) ? $sizes : [],
        'stock_qty' => (int) $row['stock_qty'],
        'status' => $row['status'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
        'api_url' => rtrim(BASE_URL, '/') . '/api/products/' . (int) $row['id'],
    ];
}

function ensureAdminBootstrap(PDO $pdo): void
{
    $count = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn();
    if ($count === 0) {
        $hash = password_hash(DEFAULT_ADMIN_PASS, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)');
        $stmt->execute([DEFAULT_ADMIN_USER, $hash]);
    }
}

function requireAdmin(): void
{
    if (empty($_SESSION['apm_admin_id'])) {
        header('Location: login.php');
        exit;
    }
}

function e(string $val): string
{
    return htmlspecialchars($val, ENT_QUOTES, 'UTF-8');
}
`;

  const htaccess = `# ============================================================================
# A Plus Mart BD — Hostinger Apache Rewrite & Security Rules
# ============================================================================

RewriteEngine On

# Protect sensitive config & SQL schema from direct browser download
<FilesMatch "^(config\\.php|database\\.sql)$">
    Require all denied
</FilesMatch>

# Handle CORS preflight cleanly
RewriteCond %{REQUEST_METHOD} OPTIONS
RewriteRule ^api/ - [R=204,L]

# Clean REST API URLs:
# GET ${fullBase}/api/products
# GET ${fullBase}/api/products/123 or ${fullBase}/api/products/product-slug
RewriteRule ^api/products/?$ api/products.php [L,QSA]
RewriteRule ^api/products/([^/]+)/?$ api/product.php?id=$1 [L,QSA]
`;

  const apiProductsPhp = `<?php
// ============================================================================
// GET /api/products  (or /api/products.php)
// Query params: ?status=active|all|draft &brand= &category= &search= &page=1 &limit=24
// ============================================================================

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    sendJson(['success' => true], 204);
}

try {
    $pdo = getPDO();

    $status = $_GET['status'] ?? 'active';
    $brand = trim((string) ($_GET['brand'] ?? ''));
    $category = trim((string) ($_GET['category'] ?? ''));
    $search = trim((string) ($_GET['search'] ?? ''));
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int) ($_GET['limit'] ?? 24)));
    $offset = ($page - 1) * $limit;

    $where = [];
    $params = [];

    if ($status !== 'all') {
        $where[] = 'status = ?';
        $params[] = $status === 'draft' ? 'draft' : 'active';
    }
    if ($brand !== '') {
        $where[] = 'brand_name = ?';
        $params[] = $brand;
    }
    if ($category !== '') {
        $where[] = 'category = ?';
        $params[] = $category;
    }
    if ($search !== '') {
        $where[] = '(name LIKE ? OR brand_name LIKE ? OR sku LIKE ? OR short_title LIKE ?)';
        $like = '%' . $search . '%';
        array_push($params, $like, $like, $like, $like);
    }

    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM products {$whereSql}");
    $countStmt->execute($params);
    $total = (int) $countStmt->fetchColumn();

    $sql = "SELECT * FROM products {$whereSql} ORDER BY id DESC LIMIT {$limit} OFFSET {$offset}";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $productIds = array_map(fn($r) => (int) $r['id'], $rows);
    $imagesMap = [];

    if ($productIds !== []) {
        $placeholders = implode(',', array_fill(0, count($productIds), '?'));
        $imgStmt = $pdo->prepare(
            "SELECT product_id, image_path FROM product_images WHERE product_id IN ({$placeholders}) ORDER BY sort_order ASC, id ASC"
        );
        $imgStmt->execute($productIds);
        foreach ($imgStmt->fetchAll() as $imgRow) {
            $pid = (int) $imgRow['product_id'];
            $imagesMap[$pid][] = $imgRow['image_path'];
        }
    }

    $products = array_map(
        fn($row) => formatProductForApi($row, $imagesMap[(int) $row['id']] ?? []),
        $rows
    );

    sendJson([
        'success' => true,
        'store' => SITE_NAME,
        'page' => $page,
        'limit' => $limit,
        'total' => $total,
        'count' => count($products),
        'products' => $products,
    ]);
} catch (Throwable $e) {
    sendJson([
        'success' => false,
        'message' => 'Failed to fetch products.',
    ], 500);
}
`;

  const apiProductPhp = `<?php
// ============================================================================
// GET /api/products/{id_or_slug} (or /api/product.php?id=1)
// ============================================================================

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    sendJson(['success' => true], 204);
}

$identifier = trim((string) ($_GET['id'] ?? $_GET['slug'] ?? ''));
if ($identifier === '') {
    sendJson(['success' => false, 'message' => 'Product ID or slug is required.'], 400);
}

try {
    $pdo = getPDO();

    if (ctype_digit($identifier)) {
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $identifier]);
    } else {
        $stmt = $pdo->prepare('SELECT * FROM products WHERE slug = ? LIMIT 1');
        $stmt->execute([$identifier]);
    }

    $row = $stmt->fetch();
    if (!$row) {
        sendJson(['success' => false, 'message' => 'Product not found.'], 404);
    }

    $imgStmt = $pdo->prepare('SELECT image_path FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 10');
    $imgStmt->execute([(int) $row['id']]);
    $images = array_column($imgStmt->fetchAll(), 'image_path');

    sendJson([
        'success' => true,
        'store' => SITE_NAME,
        'product' => formatProductForApi($row, $images),
    ]);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Server error loading product.'], 500);
}
`;

  const adminLoginPhp = `<?php
require_once __DIR__ . '/../config.php';

if (!empty($_SESSION['apm_admin_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if ($username === '' || $password === '') {
        $error = 'Please enter both username and password.';
    } else {
        try {
            $pdo = getPDO();
            ensureAdminBootstrap($pdo);
            $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $admin = $stmt->fetch();

            if ($admin && password_verify($password, $admin['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['apm_admin_id'] = (int) $admin['id'];
                $_SESSION['apm_admin_user'] = $admin['username'];
                header('Location: index.php');
                exit;
            }
            $error = 'Invalid username or password.';
        } catch (Throwable $ex) {
            $error = 'Database connection error. Verify config.php credentials.';
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Login — <?= e(SITE_NAME) ?></title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen flex items-center justify-center p-6">
  <div class="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
    <div class="mb-6">
      <p class="text-xs font-medium text-slate-500 mb-1">Catalog & API Console</p>
      <h1 class="text-2xl font-bold tracking-tight text-slate-900"><?= e(SITE_NAME) ?></h1>
    </div>

    <?php if ($error !== ''): ?>
      <div class="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
        <?= e($error) ?>
      </div>
    <?php endif; ?>

    <form method="POST" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1.5">Username</label>
        <input type="text" name="username" required autofocus
          class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900" />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
        <input type="password" name="password" required
          class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900" />
      </div>
      <button type="submit"
        class="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors">
        Sign In to Admin Panel
      </button>
    </form>
  </div>
</body>
</html>
`;

  const adminLogoutPhp = `<?php
require_once __DIR__ . '/../config.php';
$_SESSION = [];
session_destroy();
header('Location: login.php');
exit;
`;

  const adminIndexPhp = `<?php
require_once __DIR__ . '/../config.php';
requireAdmin();

$pdo = getPDO();
$search = trim((string) ($_GET['search'] ?? ''));
$status = $_GET['status'] ?? 'all';

$where = [];
$params = [];
if ($status === 'active' || $status === 'draft') {
    $where[] = 'status = ?';
    $params[] = $status;
}
if ($search !== '') {
    $where[] = '(name LIKE ? OR brand_name LIKE ? OR sku LIKE ?)';
    $like = '%' . $search . '%';
    array_push($params, $like, $like, $like);
}
$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$stmt = $pdo->prepare("SELECT * FROM products {$whereSql} ORDER BY id DESC");
$stmt->execute($params);
$products = $stmt->fetchAll();

$productIds = array_map(fn($p) => (int) $p['id'], $products);
$imagesMap = [];
if ($productIds !== []) {
    $placeholders = implode(',', array_fill(0, count($productIds), '?'));
    $imgStmt = $pdo->prepare("SELECT product_id, image_path FROM product_images WHERE product_id IN ({$placeholders}) ORDER BY sort_order ASC, id ASC");
    $imgStmt->execute($productIds);
    foreach ($imgStmt->fetchAll() as $img) {
        $imagesMap[(int) $img['product_id']][] = $img['image_path'];
    }
}

$totalCount = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
$activeCount = (int) $pdo->query("SELECT COUNT(*) FROM products WHERE status = 'active'")->fetchColumn();
$draftCount = $totalCount - $activeCount;
$liveApiEndpoint = rtrim(BASE_URL, '/') . '/api/products';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Products — <?= e(SITE_NAME) ?> Admin</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen">
  <header class="bg-white border-b border-slate-200 px-6 py-4">
    <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-6">
        <a href="index.php" class="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"><?= e(SITE_NAME) ?></a>
        <nav class="flex items-center gap-5 text-sm font-medium text-slate-600">
          <a href="index.php" class="text-slate-900">Products</a>
          <a href="product-form.php" class="hover:text-slate-900">Upload Product</a>
          <a href="<?= e($liveApiEndpoint) ?>" target="_blank" class="hover:text-slate-900">Live JSON API</a>
        </nav>
      </div>
      <div class="flex items-center gap-3">
        <a href="product-form.php" class="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap">
          + Add Product
        </a>
        <a href="logout.php" class="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg">
          Logout
        </a>
      </div>
    </div>
  </header>

  <main class="max-w-7xl mx-auto px-6 py-8">
    <?php if (!empty($_GET['msg'])): ?>
      <div class="mb-6 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
        <?= e((string) $_GET['msg']) ?>
      </div>
    <?php endif; ?>

    <!-- Live API Banner -->
    <div class="mb-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <p class="text-xs font-medium text-slate-500">Live Public Products API Endpoint</p>
        <code id="mainApiUrl" class="text-sm font-mono text-slate-900 break-all"><?= e($liveApiEndpoint) ?></code>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" onclick="copyText('<?= e($liveApiEndpoint) ?>', this)"
          class="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50">
          Copy API URL
        </button>
        <a href="<?= e($liveApiEndpoint) ?>" target="_blank"
          class="px-3.5 py-2 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800">
          Open JSON
        </a>
      </div>
    </div>

    <!-- Summary Strip -->
    <div class="grid grid-cols-3 gap-4 mb-6">
      <div class="bg-white border border-slate-200 rounded-xl p-4">
        <p class="text-xs text-slate-500">Total Products</p>
        <p class="text-2xl font-bold mt-1"><?= $totalCount ?></p>
      </div>
      <div class="bg-white border border-slate-200 rounded-xl p-4">
        <p class="text-xs text-slate-500">Active in API</p>
        <p class="text-2xl font-bold mt-1 text-emerald-700"><?= $activeCount ?></p>
      </div>
      <div class="bg-white border border-slate-200 rounded-xl p-4">
        <p class="text-xs text-slate-500">Drafts</p>
        <p class="text-2xl font-bold mt-1 text-slate-600"><?= $draftCount ?></p>
      </div>
    </div>

    <!-- Filter Bar -->
    <form method="GET" class="mb-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div class="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <a href="?status=all&search=<?= urlencode($search) ?>" class="px-3 py-1.5 text-xs font-medium rounded-md <?= $status === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600' ?>">All</a>
        <a href="?status=active&search=<?= urlencode($search) ?>" class="px-3 py-1.5 text-xs font-medium rounded-md <?= $status === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600' ?>">Active</a>
        <a href="?status=draft&search=<?= urlencode($search) ?>" class="px-3 py-1.5 text-xs font-medium rounded-md <?= $status === 'draft' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600' ?>">Draft</a>
      </div>
      <div class="flex items-center gap-2">
        <input type="text" name="search" value="<?= e($search) ?>" placeholder="Search name, brand or SKU..."
          class="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg w-full sm:w-72" />
        <input type="hidden" name="status" value="<?= e($status) ?>" />
        <button type="submit" class="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg">Search</button>
      </div>
    </form>

    <!-- Product Table -->
    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <th class="py-3 px-4">Product</th>
              <th class="py-3 px-4">Brand</th>
              <th class="py-3 px-4 text-right">Regular</th>
              <th class="py-3 px-4 text-right">Offer</th>
              <th class="py-3 px-4">Variants</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <?php if ($products === []): ?>
              <tr>
                <td colspan="7" class="py-12 text-center text-slate-500">
                  No products found. <a href="product-form.php" class="text-slate-900 font-medium underline">Upload your first product</a>.
                </td>
              </tr>
            <?php endif; ?>
            <?php foreach ($products as $p):
              $imgs = $imagesMap[(int) $p['id']] ?? [];
              $thumb = $imgs[0] ?? '';
              $colors = json_decode((string) $p['colors_json'], true) ?: [];
              $sizes = json_decode((string) $p['sizes_json'], true) ?: [];
              $itemApiUrl = rtrim(BASE_URL, '/') . '/api/products/' . (int) $p['id'];
            ?>
              <tr class="hover:bg-slate-50/80">
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <?php if ($thumb !== ''): ?>
                      <img src="<?= e(resolveImageUrl($thumb)) ?>" alt="<?= e($p['name']) ?>" class="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                    <?php else: ?>
                      <div class="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400 shrink-0">No img</div>
                    <?php endif; ?>
                    <div>
                      <div class="font-semibold text-slate-900"><?= e($p['name']) ?></div>
                      <div class="text-xs text-slate-500"><?= count($imgs) ?>/10 images · <?= e($p['sku']) ?></div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4 text-slate-700"><?= e($p['brand_name']) ?></td>
                <td class="py-3.5 px-4 text-right font-mono text-slate-600">৳<?= number_format((float) $p['regular_price'], 0) ?></td>
                <td class="py-3.5 px-4 text-right font-mono font-semibold text-slate-900">
                  <?= $p['offer_price'] !== null ? ('৳' . number_format((float) $p['offer_price'], 0)) : '—' ?>
                </td>
                <td class="py-3.5 px-4 text-xs text-slate-600">
                  <?= count($colors) ?> colors · <?= count($sizes) ?> sizes
                </td>
                <td class="py-3.5 px-4 text-xs font-medium <?= $p['status'] === 'active' ? 'text-emerald-700' : 'text-slate-500' ?>">
                  <?= ucfirst(e($p['status'])) ?>
                </td>
                <td class="py-3.5 px-4 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-2">
                    <button type="button" onclick="copyText('<?= e($itemApiUrl) ?>', this)"
                      class="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md hover:bg-slate-100">
                      Copy API
                    </button>
                    <a href="product-form.php?id=<?= (int) $p['id'] ?>"
                      class="px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100">
                      Edit
                    </a>
                    <button type="button" onclick="openDeleteModal(<?= (int) $p['id'] ?>, '<?= e(addslashes($p['name'])) ?>')"
                      class="px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </main>

  <!-- Delete Confirmation Modal -->
  <div id="deleteModal" class="hidden fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
    <div class="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
      <h3 class="text-lg font-bold text-slate-900">Delete Product</h3>
      <p class="text-sm text-slate-600 mt-2">Are you sure you want to remove <strong id="deleteTargetName"></strong>? This also deletes its uploaded images.</p>
      <form method="POST" action="delete.php" class="mt-6 flex items-center justify-end gap-3">
        <input type="hidden" name="id" id="deleteTargetId" value="" />
        <button type="button" onclick="closeDeleteModal()" class="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
        <button type="submit" class="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700">Delete Product</button>
      </form>
    </div>
  </div>

  <script>
    function copyText(text, btn) {
      navigator.clipboard.writeText(text).then(() => {
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1500);
      });
    }
    function openDeleteModal(id, name) {
      document.getElementById('deleteTargetId').value = id;
      document.getElementById('deleteTargetName').textContent = name;
      document.getElementById('deleteModal').classList.remove('hidden');
    }
    function closeDeleteModal() {
      document.getElementById('deleteModal').classList.add('hidden');
    }
  </script>
</body>
</html>
`;

  const adminProductFormPhp = `<?php
require_once __DIR__ . '/../config.php';
requireAdmin();

$pdo = getPDO();
$editId = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$isEdit = $editId > 0;
$error = '';

$product = [
    'name' => '',
    'brand_name' => '',
    'category' => 'General',
    'sku' => '',
    'short_title' => '',
    'regular_price' => '',
    'offer_price' => '',
    'stock_qty' => '10',
    'status' => 'active',
];
$existingImages = [];
$shortBlocks = [['id' => 'sd-1', 'type' => 'paragraph', 'text' => '']];
$detailsBlocks = [['id' => 'dd-1', 'type' => 'paragraph', 'text' => '']];
$colors = [];
$sizes = [];

if ($isEdit) {
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
    $stmt->execute([$editId]);
    $row = $stmt->fetch();
    if (!$row) {
        header('Location: index.php?msg=' . urlencode('Product not found.'));
        exit;
    }
    $product = $row;
    $imgStmt = $pdo->prepare('SELECT id, image_path FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC');
    $imgStmt->execute([$editId]);
    $existingImages = $imgStmt->fetchAll();

    $shortBlocks = json_decode((string) $row['short_description_json'], true) ?: $shortBlocks;
    $detailsBlocks = json_decode((string) $row['details_description_json'], true) ?: $detailsBlocks;
    $colors = json_decode((string) $row['colors_json'], true) ?: [];
    $sizes = json_decode((string) $row['sizes_json'], true) ?: [];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = trim((string) ($_POST['name'] ?? ''));
    $brandName = trim((string) ($_POST['brand_name'] ?? ''));
    $category = trim((string) ($_POST['category'] ?? 'General'));
    $sku = trim((string) ($_POST['sku'] ?? ''));
    $shortTitle = trim((string) ($_POST['short_title'] ?? ''));
    $regularPrice = (float) ($_POST['regular_price'] ?? 0);
    $offerRaw = trim((string) ($_POST['offer_price'] ?? ''));
    $offerPrice = $offerRaw !== '' ? (float) $offerRaw : null;
    $stockQty = (int) ($_POST['stock_qty'] ?? 0);
    $status = ($_POST['status'] ?? 'active') === 'draft' ? 'draft' : 'active';

    $shortDescJson = (string) ($_POST['short_description_json'] ?? '[]');
    $detailsDescJson = (string) ($_POST['details_description_json'] ?? '[]');
    $colorsJson = (string) ($_POST['colors_json'] ?? '[]');
    $sizesJson = (string) ($_POST['sizes_json'] ?? '[]');

    if ($name === '' || $brandName === '') {
        $error = 'Product Name and Brand Name are required.';
    } else {
        if (!is_dir(UPLOAD_DIR)) {
            mkdir(UPLOAD_DIR, 0755, true);
        }

        // Collect kept existing images
        $keptImages = $_POST['keep_images'] ?? [];
        if (!is_array($keptImages)) {
            $keptImages = [];
        }

        // Remove unchecked existing images from disk
        if ($isEdit) {
            foreach ($existingImages as $ex) {
                if (!in_array($ex['image_path'], $keptImages, true)) {
                    if (str_starts_with($ex['image_path'], 'uploads/products/')) {
                        $fullFile = __DIR__ . '/../' . $ex['image_path'];
                        if (is_file($fullFile)) {
                            @unlink($fullFile);
                        }
                    }
                }
            }
        }

        $finalImages = array_values($keptImages);

        // Optional external URLs (one per line)
        $urlLines = preg_split('/\\r\\n|\\r|\\n/', trim((string) ($_POST['external_image_urls'] ?? '')));
        foreach ($urlLines as $u) {
            $u = trim($u);
            if ($u !== '' && filter_var($u, FILTER_VALIDATE_URL) && count($finalImages) < MAX_PRODUCT_IMAGES) {
                $finalImages[] = $u;
            }
        }

        // Handle up to 10 uploaded files
        if (!empty($_FILES['images']['name'][0])) {
            $allowedMimes = [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/gif' => 'gif',
            ];
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $countFiles = count($_FILES['images']['name']);

            for ($i = 0; $i < $countFiles && count($finalImages) < MAX_PRODUCT_IMAGES; $i++) {
                if ($_FILES['images']['error'][$i] !== UPLOAD_ERR_OK) {
                    continue;
                }
                $tmpName = $_FILES['images']['tmp_name'][$i];
                $mime = $finfo->file($tmpName);
                if (!isset($allowedMimes[$mime])) {
                    continue;
                }
                $ext = $allowedMimes[$mime];
                $fileName = 'prod-' . time() . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
                if (move_uploaded_file($tmpName, UPLOAD_DIR . $fileName)) {
                    $finalImages[] = 'uploads/products/' . $fileName;
                }
            }
        }

        $finalImages = array_slice($finalImages, 0, MAX_PRODUCT_IMAGES);
        $slug = uniqueSlug($pdo, $name, $isEdit ? $editId : null);

        $pdo->beginTransaction();
        try {
            if ($isEdit) {
                $upd = $pdo->prepare(
                    'UPDATE products SET slug=?, name=?, brand_name=?, category=?, sku=?, short_title=?, regular_price=?, offer_price=?, short_description_json=?, details_description_json=?, colors_json=?, sizes_json=?, stock_qty=?, status=? WHERE id=?'
                );
                $upd->execute([
                    $slug, $name, $brandName, $category, $sku, $shortTitle,
                    $regularPrice, $offerPrice, $shortDescJson, $detailsDescJson,
                    $colorsJson, $sizesJson, $stockQty, $status, $editId
                ]);
                $productId = $editId;
                $pdo->prepare('DELETE FROM product_images WHERE product_id = ?')->execute([$productId]);
            } else {
                $ins = $pdo->prepare(
                    'INSERT INTO products (slug, name, brand_name, category, sku, short_title, regular_price, offer_price, short_description_json, details_description_json, colors_json, sizes_json, stock_qty, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
                );
                $ins->execute([
                    $slug, $name, $brandName, $category, $sku, $shortTitle,
                    $regularPrice, $offerPrice, $shortDescJson, $detailsDescJson,
                    $colorsJson, $sizesJson, $stockQty, $status
                ]);
                $productId = (int) $pdo->lastInsertId();
            }

            $imgIns = $pdo->prepare('INSERT INTO product_images (product_id, image_path, sort_order) VALUES (?, ?, ?)');
            foreach ($finalImages as $order => $imgPath) {
                $imgIns->execute([$productId, $imgPath, $order]);
            }

            $pdo->commit();
            header('Location: index.php?msg=' . urlencode($isEdit ? 'Product updated successfully.' : 'Product uploaded successfully.'));
            exit;
        } catch (Throwable $ex) {
            $pdo->rollBack();
            $error = 'Failed to save product: ' . $ex->getMessage();
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= $isEdit ? 'Edit Product' : 'Upload Product' ?> — <?= e(SITE_NAME) ?></title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen pb-16">
  <header class="bg-white border-b border-slate-200 px-6 py-4 mb-8">
    <div class="max-w-5xl mx-auto flex items-center justify-between">
      <div class="flex items-center gap-4">
        <a href="index.php" class="text-sm text-slate-500 hover:text-slate-900">&larr; Back to Products</a>
        <span class="text-slate-300">/</span>
        <h1 class="text-lg font-bold"><?= $isEdit ? 'Edit Product' : 'Upload New Product' ?></h1>
      </div>
      <span class="text-xs font-medium text-slate-500"><?= e(SITE_NAME) ?></span>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-6">
    <?php if ($error !== ''): ?>
      <div class="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"><?= e($error) ?></div>
    <?php endif; ?>

    <form method="POST" enctype="multipart/form-data" id="productForm" class="space-y-6">
      <input type="hidden" name="short_description_json" id="short_description_json" />
      <input type="hidden" name="details_description_json" id="details_description_json" />
      <input type="hidden" name="colors_json" id="colors_json" />
      <input type="hidden" name="sizes_json" id="sizes_json" />

      <!-- Basic Info -->
      <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 class="text-base font-bold text-slate-900">1. Product Identity & Pricing</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Product Name *</label>
            <input type="text" name="name" required value="<?= e((string) $product['name']) ?>" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Brand Name *</label>
            <input type="text" name="brand_name" required value="<?= e((string) $product['brand_name']) ?>" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-slate-700 mb-1">Short Title / Subtitle</label>
            <input type="text" name="short_title" value="<?= e((string) $product['short_title']) ?>" placeholder="e.g. Sapphire crystal · 42mm matte steel case" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Regular Price (BDT) *</label>
            <input type="number" step="0.01" name="regular_price" required value="<?= e((string) $product['regular_price']) ?>" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Offer Price (Optional)</label>
            <input type="number" step="0.01" name="offer_price" value="<?= e((string) ($product['offer_price'] ?? '')) ?>" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <input type="text" name="category" value="<?= e((string) $product['category']) ?>" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">SKU</label>
              <input type="text" name="sku" value="<?= e((string) $product['sku']) ?>" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Stock</label>
              <input type="number" name="stock_qty" value="<?= e((string) $product['stock_qty']) ?>" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="status" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="active" <?= $product['status'] === 'active' ? 'selected' : '' ?>>Active</option>
                <option value="draft" <?= $product['status'] === 'draft' ? 'selected' : '' ?>>Draft</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <!-- Multiple Images (up to 10) -->
      <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">2. Product Images (Up to 10)</h2>
            <p class="text-xs text-slate-500 mt-0.5">Select up to 10 images from your device or paste image URLs.</p>
          </div>
        </div>

        <?php if ($existingImages !== []): ?>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <?php foreach ($existingImages as $ex): ?>
              <label class="border border-slate-200 rounded-lg p-2 flex flex-col gap-2 cursor-pointer">
                <img src="<?= e(resolveImageUrl($ex['image_path'])) ?>" class="w-full h-24 object-cover rounded" />
                <span class="text-xs flex items-center gap-1.5 text-slate-700">
                  <input type="checkbox" name="keep_images[]" value="<?= e($ex['image_path']) ?>" checked /> Keep image
                </span>
              </label>
            <?php endforeach; ?>
          </div>
        <?php endif; ?>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Upload Multiple Images (JPG, PNG, WebP)</label>
          <input type="file" name="images[]" multiple accept="image/*" class="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-slate-900 file:text-white hover:file:bg-slate-800" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Or Paste External Image URLs (1 per line)</label>
          <textarea name="external_image_urls" rows="2" placeholder="https://..." class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"></textarea>
        </div>
      </section>

      <!-- Flexible Short & Details Description Blocks -->
      <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h2 class="text-base font-bold text-slate-900">3. Short Description (Paragraphs & Lists)</h2>
          <p class="text-xs text-slate-500 mb-3">Add paragraph-only, list-only, or mix both freely.</p>
          <div id="shortBlocksWrap" class="space-y-3"></div>
          <div class="flex flex-wrap gap-2 mt-3">
            <button type="button" onclick="addBlock('short', 'paragraph')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Paragraph</button>
            <button type="button" onclick="addBlock('short', 'bullet')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Bullet List</button>
            <button type="button" onclick="addBlock('short', 'numbered')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Numbered List</button>
          </div>
        </div>

        <hr class="border-slate-200" />

        <div>
          <h2 class="text-base font-bold text-slate-900">4. Details Description (Paragraphs & Lists)</h2>
          <p class="text-xs text-slate-500 mb-3">Full specifications, care guide, or storytelling blocks.</p>
          <div id="detailsBlocksWrap" class="space-y-3"></div>
          <div class="flex flex-wrap gap-2 mt-3">
            <button type="button" onclick="addBlock('details', 'paragraph')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Paragraph</button>
            <button type="button" onclick="addBlock('details', 'bullet')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Bullet List</button>
            <button type="button" onclick="addBlock('details', 'numbered')" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Numbered List</button>
          </div>
        </div>
      </section>

      <!-- Colors & Sizes -->
      <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h2 class="text-base font-bold text-slate-900 mb-3">5. Color Variants & Sizes</h2>
          <div id="colorsWrap" class="space-y-2 mb-3"></div>
          <button type="button" onclick="addColor()" class="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50">+ Add Color Variant</button>
        </div>
        <hr class="border-slate-200" />
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-2">Sizes (Comma-separated, e.g. S, M, L, XL or 40, 41, 42)</label>
          <input type="text" id="sizesInput" value="<?= e(implode(', ', $sizes)) ?>" placeholder="S, M, L, XL" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
      </section>

      <div class="flex items-center justify-end gap-3">
        <a href="index.php" class="px-5 py-2.5 text-sm font-medium border border-slate-300 rounded-lg bg-white">Cancel</a>
        <button type="submit" class="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg">
          <?= $isEdit ? 'Save Product Changes' : 'Publish Product' ?>
        </button>
      </div>
    </form>
  </main>

  <script>
    const state = {
      short: <?= json_encode($shortBlocks, JSON_UNESCAPED_UNICODE) ?>,
      details: <?= json_encode($detailsBlocks, JSON_UNESCAPED_UNICODE) ?>,
      colors: <?= json_encode($colors, JSON_UNESCAPED_UNICODE) ?>
    };

    function renderBlocks(target) {
      const wrap = document.getElementById(target === 'short' ? 'shortBlocksWrap' : 'detailsBlocksWrap');
      wrap.innerHTML = '';
      state[target].forEach((blk, idx) => {
        const card = document.createElement('div');
        card.className = 'p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2';
        const header = document.createElement('div');
        header.className = 'flex items-center justify-between text-xs font-medium text-slate-600';
        header.innerHTML = '<span>' + (blk.type === 'paragraph' ? 'Paragraph Block' : (blk.style === 'numbered' ? 'Numbered List Block' : 'Bullet List Block')) + '</span>';
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = 'Remove';
        rm.className = 'text-red-600 hover:underline';
        rm.onclick = () => { state[target].splice(idx, 1); renderBlocks(target); };
        header.appendChild(rm);
        card.appendChild(header);

        if (blk.type === 'paragraph') {
          const ta = document.createElement('textarea');
          ta.rows = 3;
          ta.value = blk.text || '';
          ta.placeholder = 'Write paragraph content...';
          ta.className = 'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md';
          ta.oninput = (e) => { blk.text = e.target.value; };
          card.appendChild(ta);
        } else {
          const ta = document.createElement('textarea');
          ta.rows = 3;
          ta.value = (blk.items || []).join('\\n');
          ta.placeholder = 'Enter one list item per line...';
          ta.className = 'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md';
          ta.oninput = (e) => { blk.items = e.target.value.split('\\n'); };
          card.appendChild(ta);
        }
        wrap.appendChild(card);
      });
    }

    function addBlock(target, mode) {
      const id = target + '-' + Date.now();
      if (mode === 'paragraph') {
        state[target].push({ id, type: 'paragraph', text: '' });
      } else {
        state[target].push({ id, type: 'list', style: mode, items: [''] });
      }
      renderBlocks(target);
    }

    function renderColors() {
      const wrap = document.getElementById('colorsWrap');
      wrap.innerHTML = '';
      state.colors.forEach((c, idx) => {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2';
        row.innerHTML = \`
          <input type="color" value="\${c.hex || '#1e293b'}" class="w-10 h-9 border border-slate-300 rounded cursor-pointer" />
          <input type="text" value="\${c.name || ''}" placeholder="Color Name (e.g. Midnight Black)" class="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          <input type="number" value="\${c.stock ?? 0}" placeholder="Stock" class="w-24 px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          <button type="button" class="px-2.5 py-2 text-xs text-red-600 border border-red-200 rounded-lg">Remove</button>
        \`;
        const inputs = row.querySelectorAll('input');
        inputs[0].oninput = (e) => { c.hex = e.target.value; };
        inputs[1].oninput = (e) => { c.name = e.target.value; };
        inputs[2].oninput = (e) => { c.stock = parseInt(e.target.value || '0', 10); };
        row.querySelector('button').onclick = () => { state.colors.splice(idx, 1); renderColors(); };
        wrap.appendChild(row);
      });
    }

    function addColor() {
      state.colors.push({ name: '', hex: '#0f172a', stock: 10 });
      renderColors();
    }

    document.getElementById('productForm').addEventListener('submit', () => {
      document.getElementById('short_description_json').value = JSON.stringify(state.short);
      document.getElementById('details_description_json').value = JSON.stringify(state.details);
      document.getElementById('colors_json').value = JSON.stringify(state.colors.filter(c => (c.name || '').trim() !== ''));
      const rawSizes = document.getElementById('sizesInput').value.split(',').map(s => s.trim()).filter(Boolean);
      document.getElementById('sizes_json').value = JSON.stringify(rawSizes);
    });

    renderBlocks('short');
    renderBlocks('details');
    renderColors();
  </script>
</body>
</html>
`;

  const adminDeletePhp = `<?php
require_once __DIR__ . '/../config.php';
requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.php');
    exit;
}

$id = (int) ($_POST['id'] ?? 0);
if ($id <= 0) {
    header('Location: index.php?msg=' . urlencode('Invalid product ID.'));
    exit;
}

$pdo = getPDO();
$imgStmt = $pdo->prepare('SELECT image_path FROM product_images WHERE product_id = ?');
$imgStmt->execute([$id]);
foreach ($imgStmt->fetchAll() as $img) {
    if (str_starts_with($img['image_path'], 'uploads/products/')) {
        $fullPath = __DIR__ . '/../' . $img['image_path'];
        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
    }
}

$del = $pdo->prepare('DELETE FROM products WHERE id = ?');
$del->execute([$id]);

header('Location: index.php?msg=' . urlencode('Product deleted successfully.'));
exit;
`;

  const uploadsHtaccess = `# Disable PHP execution inside uploads directory for security
<FilesMatch "\\.(php|phtml|php3|php4|php5|phar)$">
    Require all denied
</FilesMatch>
`;

  const readmeTxt = `================================================================================
A Plus Mart BD — Hostinger PHP & MySQL Deployment Guide
================================================================================

1. CREATE MYSQL DATABASE IN HOSTINGER hPANEL
   - Log in to Hostinger hPanel -> Databases -> Management.
   - Create a new MySQL Database and Database User.
   - Open phpMyAdmin for that database and import "database.sql".

2. UPLOAD FILES TO HOSTINGER FILE MANAGER
   - Open Hostinger File Manager -> public_html/ (or a subfolder like public_html/api-store/).
   - Upload all files from this ZIP keeping the exact folder structure:
     - config.php
     - .htaccess
     - api/products.php
     - api/product.php
     - admin/login.php
     - admin/index.php
     - admin/product-form.php
     - admin/delete.php
     - admin/logout.php
     - uploads/products/ (ensure folder permission is 755)

3. VERIFY config.php
   - Check DB_HOST, DB_NAME, DB_USER, DB_PASS, and BASE_URL in config.php.
   - Default Admin Login:
     Username: ${adminUser}
     Password: ${adminPass}

4. YOUR LIVE URLS
   - Admin Panel: ${fullBase}/admin/login.php
   - All Products API: ${fullBase}/api/products
   - Single Product API: ${fullBase}/api/products/1
   - Filter by Brand: ${fullBase}/api/products?brand=Aeterna+Horology
   - Search API: ${fullBase}/api/products?search=watch
`;

  return [
    {
      path: 'database.sql',
      title: 'database.sql',
      language: 'sql',
      description: 'MySQL schema for products, up to 10 ordered product_images, admins, and 1 sample product.',
      content: databaseSql,
    },
    {
      path: 'config.php',
      title: 'config.php',
      language: 'php',
      description: 'Hostinger MySQL PDO connection, CORS JSON sender, block-to-HTML helper, and auth guard.',
      content: configPhp,
    },
    {
      path: '.htaccess',
      title: '.htaccess',
      language: 'apache',
      description: 'Clean REST endpoints (/api/products & /api/products/{id}) and config protection.',
      content: htaccess,
    },
    {
      path: 'api/products.php',
      title: 'api/products.php',
      language: 'php',
      description: 'Public JSON API returning products with up to 10 images, blocks + HTML descriptions, colors, and sizes.',
      content: apiProductsPhp,
    },
    {
      path: 'api/product.php',
      title: 'api/product.php',
      language: 'php',
      description: 'Public single-product JSON API lookup by numeric ID or URL slug.',
      content: apiProductPhp,
    },
    {
      path: 'admin/index.php',
      title: 'admin/index.php',
      language: 'php',
      description: 'Hostinger Admin product table with search, status filter, copy API link, edit, and delete.',
      content: adminIndexPhp,
    },
    {
      path: 'admin/product-form.php',
      title: 'admin/product-form.php',
      language: 'php',
      description: 'Upload & Edit form with up to 10 images, Paragraph/List block builder, color swatches, and sizes.',
      content: adminProductFormPhp,
    },
    {
      path: 'admin/login.php',
      title: 'admin/login.php',
      language: 'php',
      description: 'Secure bcrypt session login page for A Plus Mart BD Admin.',
      content: adminLoginPhp,
    },
    {
      path: 'admin/delete.php',
      title: 'admin/delete.php',
      language: 'php',
      description: 'Safe POST handler to delete a product and remove its uploaded images.',
      content: adminDeletePhp,
    },
    {
      path: 'admin/logout.php',
      title: 'admin/logout.php',
      language: 'php',
      description: 'Session logout endpoint.',
      content: adminLogoutPhp,
    },
    {
      path: 'uploads/products/.htaccess',
      title: 'uploads/products/.htaccess',
      language: 'apache',
      description: 'Prevents script execution inside the uploads folder.',
      content: uploadsHtaccess,
    },
    {
      path: 'README-HOSTINGER.txt',
      title: 'README-HOSTINGER.txt',
      language: 'text',
      description: 'Step-by-step Hostinger deployment checklist.',
      content: readmeTxt,
    },
  ];
}
