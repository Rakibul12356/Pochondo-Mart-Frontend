export const createPlaceholderArt = (label, bg = '#eef2ff', fg = '#4338ca') => {
  const safeLabel = String(label || 'Product').slice(0, 22).replace(/[&<>"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="480" viewBox="0 0 600 480">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#f8fafc"/>
      </linearGradient>
    </defs>
    <rect width="600" height="480" fill="url(#g)"/>
    <circle cx="300" cy="200" r="84" fill="${fg}" fill-opacity="0.1"/>
    <rect x="255" y="155" width="90" height="90" rx="20" fill="${fg}" fill-opacity="0.18"/>
    <path d="M276 205l18-20 14 14 18-22 18 28h-68z" fill="${fg}" fill-opacity="0.75"/>
    <text x="300" y="330" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600" fill="#1e293b">${safeLabel}</text>
    <text x="300" y="362" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" fill="#64748b">Pochondo Verified Item</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};
