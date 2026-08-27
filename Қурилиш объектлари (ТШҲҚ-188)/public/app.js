// Application State
let appState = {
  positions: [],
  sites: [],
  filteredSites: [],
  currentSite: null,
  currentPosId: 'p1',
  viewMode: 'grid', // 'grid' or 'table'
  activeTab: 'tabDashboard',
  stats: null,
  isNetlify: false
};

// Default Credentials for Authentication
const DEFAULT_AUTH = {
  username: 'admin',
  password: 'admin123'
};

// DOM Content Loaded Handler
document.addEventListener('DOMContentLoaded', () => {
  checkAuthStatus();
  setupEventListeners();
});

// Check Authentication & Access Lock
function checkAuthStatus() {
  const isLoggedIn = localStorage.getItem('qn_is_logged_in') === 'true';
  const loginScreen = document.getElementById('loginScreen');

  if (isLoggedIn) {
    loginScreen.classList.remove('active');
    initApp();
  } else {
    loginScreen.classList.add('active');
  }
}

// Get Saved Credentials
function getStoredAuth() {
  const saved = localStorage.getItem('qn_auth_credentials');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return DEFAULT_AUTH;
}

// Initialize Application
async function initApp() {
  await fetchServerInfo();
  await fetchPositions();
  await fetchSites();
  await fetchDashboardStats();
  renderRegionFilter();
  renderPosDefectFilter();
}

// Event Listeners Setup
function setupEventListeners() {
  // Login Form Handler
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('loginUsername').value.trim();
    const pass = document.getElementById('loginPassword').value.trim();
    const auth = getStoredAuth();

    if (user === auth.username && pass === auth.password) {
      document.getElementById('loginError').style.display = 'none';
      localStorage.setItem('qn_is_logged_in', 'true');
      document.getElementById('loginScreen').classList.remove('active');
      initApp();
    } else {
      document.getElementById('loginError').style.display = 'flex';
    }
  });

  // Logout Handler
  document.getElementById('btnLogout').addEventListener('click', () => {
    if (confirm('Тизимдан чиқишни хоҳлайсизми?')) {
      localStorage.setItem('qn_is_logged_in', 'false');
      document.getElementById('loginScreen').classList.add('active');
    }
  });

  // Change Auth Credentials Form
  const authForm = document.getElementById('changeAuthForm');
  if (authForm) {
    authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newU = document.getElementById('newUsername').value.trim();
      const newP = document.getElementById('newPassword').value.trim();
      if (newU && newP) {
        localStorage.setItem('qn_auth_credentials', JSON.stringify({ username: newU, password: newP }));
        alert('Логин ва пароль муваффақиятли янгиланди!');
      }
    });
  }

  // Navigation Tabs Switcher
  document.querySelectorAll('.nav-tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', (e) => {
      const targetTab = e.currentTarget.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  // Theme Toggle
  document.getElementById('btnThemeToggle').addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    document.body.classList.toggle('dark-theme');
    const isLight = document.body.classList.contains('light-theme');
    document.getElementById('btnThemeToggle').innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  });

  // Search & Filters
  document.getElementById('searchInput').addEventListener('input', filterAndRenderSites);
  document.getElementById('regionFilter').addEventListener('change', filterAndRenderSites);
  document.getElementById('typeFilter').addEventListener('change', filterAndRenderSites);
  document.getElementById('sizeFilter').addEventListener('change', filterAndRenderSites);
  document.getElementById('statusFilter').addEventListener('change', filterAndRenderSites);
  document.getElementById('progressFilter').addEventListener('change', filterAndRenderSites);
  document.getElementById('posDefectFilter').addEventListener('change', filterAndRenderSites);

  // View Switch
  document.getElementById('viewGridBtn').addEventListener('click', () => setViewMode('grid'));
  document.getElementById('viewTableBtn').addEventListener('click', () => setViewMode('table'));

  // Modals Close handlers
  document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.target.closest('.modal').classList.remove('active');
    });
  });

  // New Site Modal Open
  document.getElementById('btnNewObject').addEventListener('click', () => {
    document.getElementById('siteForm').reset();
    document.getElementById('siteEditId').value = '';
    document.getElementById('modalObjectFormTitle').textContent = 'Янги Қурилиш Объекти Қўшиш';
    document.getElementById('objectModal').classList.add('active');
  });

  // Site Form Submit
  document.getElementById('siteForm').addEventListener('submit', handleSaveSite);

  // Position Form Submit inside Inspection Modal
  document.getElementById('posForm').addEventListener('submit', handleSavePosition);

  // Photo Upload Handlers
  const dropzone = document.getElementById('photoDropzone');
  const fileInput = document.getElementById('photoFileInput');

  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => handleFileUpload(e.target.files));

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.style.borderColor = 'var(--accent-primary)';
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.style.borderColor = 'var(--border-hover)';
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.style.borderColor = 'var(--border-hover)';
    if (e.dataTransfer.files.length) handleFileUpload(e.dataTransfer.files);
  });

  // Lightbox Close
  document.querySelector('.lightbox-close').addEventListener('click', () => {
    document.getElementById('lightboxModal').classList.remove('active');
  });

  // PDF Export Handler
  document.getElementById('btnExportPDF').addEventListener('click', exportToPDF);

  // Settings Form Submit
  document.getElementById('settingsForm').addEventListener('submit', handleSaveSettings);
}

// Switch Website Navigation Tabs
function switchTab(tabId) {
  appState.activeTab = tabId;
  
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
  });

  document.querySelectorAll('.tab-content').forEach(sec => {
    sec.classList.toggle('active', sec.id === tabId);
  });
}

// Fetch Server Info or Fallback to Netlify Mode
async function fetchServerInfo() {
  try {
    const res = await fetch('/api/server-info');
    const data = await res.json();
    if (data.success && data.lanUrl) {
      document.getElementById('lanUrlText').textContent = data.lanUrl;
    }
  } catch (e) {
    appState.isNetlify = true;
    document.getElementById('lanUrlText').textContent = 'Netlify Cloud Active';
  }
}

// Default 12 Positions Definition
const defaultPositionsSeed = [
  { id: 'p1', title: '1. Ҳудудни ўраш, тасдиқланган банер ўрнатиш ва объект паспорти', desc: 'Объект атрофи тўлиқ ўралганлиги, паспорт ва банер борлиги' },
  { id: 'p2', title: '2. Назорат пункти, ва техник хоналар', desc: 'Назорат пости ва ишчи-ходимлар учун техник хоналар' },
  { id: 'p3', title: '3. Автомобил ювиш жойи (эстакада ва карчер)', desc: 'Транспорт воситалари ғилдиракларини ювиш эстакадаси ва карчер' },
  { id: 'p4', title: '4. Сув пуркагич (пушка ва кириш чиқиш жойида микроклимат)', desc: 'Чаг-ғуборни бостирувчи сув пуркагич ва микроклимат тизими' },
  { id: 'p5', title: '5. Ёпиқ тарнов ва маҳсустранс билан шартнома имзолаш', desc: 'Қурилиш чиқиндиларини чиқариш бўйича шартнома ва ёпиқ тарнов' },
  { id: 'p6', title: '6. Экологик датчик', desc: 'Ҳаво тозалиги ва чанг даражасини ўлчовчи экологик датчик' },
  { id: 'p7', title: '7. Қудуқ ва ҳисоблагич хонаси', desc: 'Сув қудуғи ва ҳисоблагич хонаси мавжудлиги' },
  { id: 'p8', title: '8. Камера ва тунги ёритиш чироғлари ўрнатиш ҳамда видео кузатув бўлимига улаш', desc: 'Тунги ёритиш ва марказий видеокузатув тизимига уланганлик' },
  { id: 'p9', title: '9. Қурилиш ички ҳудудида вақтинчалик йўлаклар ташкил қилиш', desc: 'Ички ҳудудда пиёдалар ва транспорт учун вақтинчалик қатнов йўлаклари' },
  { id: 'p10', title: '10. Муҳандислик тармоқларига уланиш (сув, электр)', desc: 'Вақтинчалик ёки доимий электр ва сув тармоқларига мувофиқ уланиш' },
  { id: 'p11', title: '11. Юк автомобилларини қурилишдан чиқаётганда усти ёпиқ бўлиши', desc: 'Юк ташувчи транспортлар брезент/ёпқич билан ёпилиши назорати' },
  { id: 'p12', title: '12. Ёнғин хавфсизлиги бурчаги', desc: 'Ёнғинга қарши анжомлар ва бурчак ташкил этилганлиги' }
];

// Fetch 12 Positions (with Netlify LocalStorage fallback)
async function fetchPositions() {
  try {
    const res = await fetch('/api/positions');
    const data = await res.json();
    if (data.success) {
      appState.positions = data.positions;
      renderSettingsInputs();
      return;
    }
  } catch (err) {}

  // Netlify LocalStorage Fallback
  const saved = localStorage.getItem('qn_positions');
  if (saved) {
    try { appState.positions = JSON.parse(saved); renderSettingsInputs(); return; } catch (e) {}
  }
  appState.positions = defaultPositionsSeed;
  localStorage.setItem('qn_positions', JSON.stringify(appState.positions));
  renderSettingsInputs();
}

// Generate 161 Seed Sites for Netlify Mode
function generateNetlifySeedSites() {
  const regions = [
    'Тошкент ш., Юнусобод т.', 'Тошкент ш., Чилонзор т.', 'Тошкент ш., Мирзо Улуғбек т.',
    'Тошкент ш., Яккасарой т.', 'Тошкент ш., Шайхонтоҳур т.', 'Тошкент ш., Сергели т.',
    'Тошкент ш., Миробод т.', 'Тошкент ш., Яшнобод т.', 'Тошкент ш., Олмазор т.', 'Тошкент ш., Учтепа т.'
  ];
  const objectTypes = ['Турар-жой', 'Ижтимоий', 'Нотурар'];
  const sizes = ['Катта', 'Ўрта', 'Кичик'];
  const contractors = ['ООО "Grand Stroy Build"', 'ООО "УзҚурилишМонтаж"', 'ООО "Orient Construction"', 'ООО "Toshkent Inshoot"'];
  const inspectors = ['Элёр Саидкамолов', 'Жаҳонгир Аҳмедов', 'Шоҳруҳ Раҳимов', 'Сардор Олимов'];

  const sites = [];
  for (let i = 1; i <= 161; i++) {
    const reg = regions[(i - 1) % regions.length];
    const objType = objectTypes[(i - 1) % objectTypes.length];
    const size = sizes[(i - 1) % sizes.length];
    const status = (i % 7 === 0) ? 'Тўхтатилган' : 'Жараёнда';
    const progress = (i % 3 === 0) ? '95% юқори' : '95% паст';
    const code = `ТШҲҚ-${String(i).padStart(3, '0')}`;
    const name = `${objType} муассаса объекти №${i}`;
    const contractor = contractors[(i - 1) % contractors.length];
    const inspector = inspectors[(i - 1) % inspectors.length];

    const posObj = {};
    defaultPositionsSeed.forEach((p, idx) => {
      let pStatus = 'Ўрнатилди';
      if ((i + idx) % 5 === 0) pStatus = 'Талаб этилади';
      else if ((i + idx) % 9 === 0) pStatus = 'Талаб этилмайди';

      posObj[p.id] = {
        status: pStatus,
        notes: pStatus === 'Талаб этилади' ? `${p.title} бўйича камчилик мавжуд.` : 'Талабга жавоб беради.',
        photos: [],
        updatedAt: new Date().toISOString().split('T')[0],
        inspector: inspector
      };
    });

    sites.push({
      id: i,
      code: code,
      name: name,
      region: reg,
      address: `${reg}, Кўча №${i}, ${i * 2}-уй`,
      coordinates: `${(41.28 + i * 0.001).toFixed(6)}, ${(69.24 + i * 0.001).toFixed(6)}`,
      objectType: objType,
      size: size,
      status: status,
      progressCategory: progress,
      contractor: contractor,
      inspector: inspector,
      positions: posObj
    });
  }
  return sites;
}

// Fetch Sites (with Netlify LocalStorage fallback)
async function fetchSites() {
  try {
    const res = await fetch('/api/sites');
    const data = await res.json();
    if (data.success) {
      appState.sites = data.sites;
      filterAndRenderSites();
      return;
    }
  } catch (err) {}

  // Netlify Fallback
  const saved = localStorage.getItem('qn_sites_161');
  if (saved) {
    try { appState.sites = JSON.parse(saved); filterAndRenderSites(); return; } catch (e) {}
  }

  appState.sites = generateNetlifySeedSites();
  localStorage.setItem('qn_sites_161', JSON.stringify(appState.sites));
  filterAndRenderSites();
}

// Save Sites to LocalStorage (Netlify helper)
function saveNetlifySites() {
  if (appState.isNetlify || !window.location.port) {
    localStorage.setItem('qn_sites_161', JSON.stringify(appState.sites));
  }
}

// Calculate Dashboard Stats
async function fetchDashboardStats() {
  try {
    const res = await fetch('/api/dashboard-stats');
    const data = await res.json();
    if (data.success) {
      appState.stats = data.stats;
      renderDashboardStats();
      renderPositionsGrid();
      return;
    }
  } catch (e) {}

  // Local Calculate for Netlify
  const sites = appState.sites;
  const stats = {
    total: sites.length,
    inProgress: sites.filter(s => s.status === 'Жараёнда').length,
    stopped: sites.filter(s => s.status === 'Тўхтатилган').length,
    above95: sites.filter(s => s.progressCategory === '95% юқори').length,
    below95: sites.filter(s => s.progressCategory === '95% паст').length,
    objectTypes: {
      residential: sites.filter(s => s.objectType === 'Турар-жой').length,
      social: sites.filter(s => s.objectType === 'Ижтимоий').length,
      nonResidential: sites.filter(s => s.objectType === 'Нотурар').length
    },
    sizes: {
      large: sites.filter(s => s.size === 'Катта').length,
      medium: sites.filter(s => s.size === 'Ўрта').length,
      small: sites.filter(s => s.size === 'Кичик').length
    },
    positionStats: {}
  };

  appState.positions.forEach(pos => {
    stats.positionStats[pos.id] = { installed: 0, required: 0, notRequired: 0, photosCount: 0 };
  });

  sites.forEach(site => {
    Object.keys(site.positions || {}).forEach(posId => {
      if (stats.positionStats[posId]) {
        const p = site.positions[posId];
        if (p.status === 'Ўрнатилди') stats.positionStats[posId].installed++;
        else if (p.status === 'Талаб этилади') stats.positionStats[posId].required++;
        else if (p.status === 'Талаб этилмайди') stats.positionStats[posId].notRequired++;
        if (p.photos) stats.positionStats[posId].photosCount += p.photos.length;
      }
    });
  });

  appState.stats = stats;
  renderDashboardStats();
  renderPositionsGrid();
}

// Render Dashboard KPI Cards & Analytics Charts
function renderDashboardStats() {
  if (!appState.stats) return;
  const s = appState.stats;
  
  document.getElementById('statTotal').textContent = s.total;
  document.getElementById('statInProgress').textContent = s.inProgress;
  document.getElementById('statStopped').textContent = s.stopped;
  document.getElementById('statAbove95').textContent = s.above95;

  document.getElementById('qsTotal').textContent = s.total;
  document.getElementById('qsInProgress').textContent = s.inProgress;
  document.getElementById('qsAbove95').textContent = s.above95;

  const total = s.total || 1;
  document.getElementById('barInProgress').style.width = `${Math.round((s.inProgress / total) * 100)}%`;
  document.getElementById('barStopped').style.width = `${Math.round((s.stopped / total) * 100)}%`;
  document.getElementById('barAbove95').style.width = `${Math.round((s.above95 / total) * 100)}%`;

  // Types Distribution
  const resVal = s.objectTypes ? s.objectTypes.residential || 0 : 0;
  const socVal = s.objectTypes ? s.objectTypes.social || 0 : 0;
  const nonResVal = s.objectTypes ? s.objectTypes.nonResidential || 0 : 0;

  document.getElementById('valResidential').textContent = `${resVal} та (${Math.round((resVal/total)*100)}%)`;
  document.getElementById('valSocial').textContent = `${socVal} та (${Math.round((socVal/total)*100)}%)`;
  document.getElementById('valNonRes').textContent = `${nonResVal} та (${Math.round((nonResVal/total)*100)}%)`;

  document.getElementById('barResidential').style.width = `${Math.round((resVal/total)*100)}%`;
  document.getElementById('barSocial').style.width = `${Math.round((socVal/total)*100)}%`;
  document.getElementById('barNonRes').style.width = `${Math.round((nonResVal/total)*100)}%`;

  // Sizes Distribution
  const sizeL = s.sizes ? s.sizes.large || 0 : 0;
  const sizeM = s.sizes ? s.sizes.medium || 0 : 0;
  const sizeS = s.sizes ? s.sizes.small || 0 : 0;

  document.getElementById('valSizeLarge').textContent = `${sizeL} та (${Math.round((sizeL/total)*100)}%)`;
  document.getElementById('valSizeMedium').textContent = `${sizeM} та (${Math.round((sizeM/total)*100)}%)`;
  document.getElementById('valSizeSmall').textContent = `${sizeS} та (${Math.round((sizeS/total)*100)}%)`;

  document.getElementById('barSizeLarge').style.width = `${Math.round((sizeL/total)*100)}%`;
  document.getElementById('barSizeMedium').style.width = `${Math.round((sizeM/total)*100)}%`;
  document.getElementById('barSizeSmall').style.width = `${Math.round((sizeS/total)*100)}%`;
}

// Render 12 Positions Progress Grid
function renderPositionsGrid() {
  const grid = document.getElementById('positionsGrid');
  if (!appState.stats || !appState.stats.positionStats) return;

  grid.innerHTML = '';
  appState.positions.forEach(pos => {
    const pStat = appState.stats.positionStats[pos.id] || { installed: 0, required: 0, notRequired: 0, total: 161 };
    const instPct = Math.round((pStat.installed / appState.stats.total) * 100);

    const card = document.createElement('div');
    card.className = 'pos-summary-card';
    card.onclick = () => {
      document.getElementById('posDefectFilter').value = pos.id;
      filterAndRenderSites();
      switchTab('tabObjects');
    };

    card.innerHTML = `
      <div class="pos-card-title">${pos.title}</div>
      <div class="pos-card-stats">
        <span><i class="fa-solid fa-check text-success"></i> ${pStat.installed} ўрнатилди</span>
        <span><i class="fa-solid fa-triangle-exclamation text-danger"></i> ${pStat.required} талаб этилади</span>
        <span><i class="fa-solid fa-camera"></i> ${pStat.photosCount} сурат</span>
      </div>
      <div class="stat-progress" style="margin-top: 4px;">
        <div class="progress-bar" style="width: ${instPct}%"></div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Render Region Filter Options
function renderRegionFilter() {
  const regions = [...new Set(appState.sites.map(s => s.region))].filter(Boolean);
  const select = document.getElementById('regionFilter');
  select.innerHTML = '<option value="">Барча ҳудудлар</option>';
  regions.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r;
    opt.textContent = r;
    select.appendChild(opt);
  });
}

// Render Position Defect Filter Options
function renderPosDefectFilter() {
  const select = document.getElementById('posDefectFilter');
  select.innerHTML = '<option value="">Талаб этиладиган позиция</option>';
  appState.positions.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.title;
    select.appendChild(opt);
  });
}

// Filter Shortcuts
function filterByStatus(val) {
  document.getElementById('statusFilter').value = val;
  filterAndRenderSites();
}

function filterByProgress(val) {
  document.getElementById('progressFilter').value = val;
  filterAndRenderSites();
}

// Filter and Render Sites
function filterAndRenderSites() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const region = document.getElementById('regionFilter').value;
  const objectType = document.getElementById('typeFilter').value;
  const size = document.getElementById('sizeFilter').value;
  const status = document.getElementById('statusFilter').value;
  const progressCategory = document.getElementById('progressFilter').value;
  const posDefect = document.getElementById('posDefectFilter').value;

  appState.filteredSites = appState.sites.filter(site => {
    if (q) {
      const matchQ = site.name.toLowerCase().includes(q) ||
                     site.code.toLowerCase().includes(q) ||
                     (site.address && site.address.toLowerCase().includes(q)) ||
                     (site.coordinates && site.coordinates.toLowerCase().includes(q)) ||
                     (site.contractor && site.contractor.toLowerCase().includes(q)) ||
                     (site.inspector && site.inspector.toLowerCase().includes(q));
      if (!matchQ) return false;
    }

    if (region && site.region !== region) return false;
    if (objectType && site.objectType !== objectType) return false;
    if (size && site.size !== size) return false;
    if (status && site.status !== status) return false;
    if (progressCategory && site.progressCategory !== progressCategory) return false;
    if (posDefect && (!site.positions[posDefect] || site.positions[posDefect].status !== 'Талаб этилади')) return false;

    return true;
  });

  renderSitesView();
}

// Set View Mode (Grid vs Table)
function setViewMode(mode) {
  appState.viewMode = mode;
  document.getElementById('viewGridBtn').classList.toggle('active', mode === 'grid');
  document.getElementById('viewTableBtn').classList.toggle('active', mode === 'table');
  renderSitesView();
}

// Render Sites View (Grid or Table)
function renderSitesView() {
  const container = document.getElementById('objectsContainer');
  container.innerHTML = '';

  if (appState.filteredSites.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--text-muted);">
        <i class="fa-solid fa-folder-open" style="font-size: 3rem; margin-bottom: 1rem;"></i>
        <p>Ҳеч қандай объект топилмади</p>
      </div>
    `;
    return;
  }

  if (appState.viewMode === 'grid') {
    container.className = 'objects-grid-view';
    appState.filteredSites.forEach(site => {
      const card = createSiteCard(site);
      container.appendChild(card);
    });
  } else {
    container.className = '';
    const table = createSiteTable(appState.filteredSites);
    container.appendChild(table);
  }
}

// Helper: Calculate Installed Score
function getSiteScore(site) {
  const posKeys = Object.keys(site.positions || {});
  if (posKeys.length === 0) return { installed: 0, required: 0, notRequired: 0, photos: 0, pct: 0 };
  
  let instCount = 0;
  let reqCount = 0;
  let notReqCount = 0;
  let photosCount = 0;

  posKeys.forEach(k => {
    const p = site.positions[k];
    if (p.status === 'Ўрнатилди') instCount++;
    else if (p.status === 'Талаб этилади') reqCount++;
    else if (p.status === 'Талаб этилмайди') notReqCount++;
    if (p.photos) photosCount += p.photos.length;
  });

  const pct = Math.round((instCount / 12) * 100);
  return { installed: instCount, required: reqCount, notRequired: notReqCount, photos: photosCount, pct };
}

// Create Site Card Element
function createSiteCard(site) {
  const card = document.createElement('div');
  card.className = 'site-card';

  const score = getSiteScore(site);
  let statusBadgeClass = site.status === 'Жараёнда' ? 'badge-success' : 'badge-danger';
  let progressBadgeClass = site.progressCategory === '95% юқори' ? 'badge-success' : 'badge-warning';

  card.innerHTML = `
    <div class="site-card-header">
      <h3 class="site-title">${site.name}</h3>
      <span class="site-code">${site.code}</span>
    </div>

    <div class="site-card-body">
      <div><i class="fa-solid fa-location-dot"></i> ${site.address || site.region}</div>
      <div><i class="fa-solid fa-map-pin"></i> Координата: <strong>${site.coordinates || '-'}</strong></div>
      <div><i class="fa-solid fa-building-flag"></i> Тури: <strong>${site.objectType}</strong> | Ҳажми: <strong>${site.size}</strong></div>
      <div><i class="fa-solid fa-user-gear"></i> Текширувчи: ${site.inspector || 'Бириктирилмаган'}</div>
      <div><i class="fa-solid fa-camera"></i> Суратлар: <strong>${score.photos} та</strong> | Ўрнатилди: <strong>${score.installed}/12</strong></div>
    </div>

    <div class="site-card-footer">
      <div style="display:flex; gap: 4px; flex-wrap:wrap;">
        <span class="compliance-badge ${statusBadgeClass}">${site.status}</span>
        <span class="compliance-badge ${progressBadgeClass}">${site.progressCategory}</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openInspectionModal(${site.id})">
        <i class="fa-solid fa-sliders"></i> Ўрганиш
      </button>
    </div>
  `;

  return card;
}

// Create Site Table Element
function createSiteTable(sites) {
  const table = document.createElement('table');
  table.className = 'objects-table-view';

  table.innerHTML = `
    <thead>
      <tr>
        <th>Шифр</th>
        <th>Объект номи</th>
        <th>Манзили</th>
        <th>Координатаси</th>
        <th>Тури / Ҳажми</th>
        <th>Ҳолати</th>
        <th>Фоизи</th>
        <th>Позициялар (Ўрнатилди)</th>
        <th>Амаллар</th>
      </tr>
    </thead>
    <tbody>
      ${sites.map(site => {
        const score = getSiteScore(site);
        let badgeStatus = site.status === 'Жараёнда' ? 'badge-success' : 'badge-danger';
        let badgeProgress = site.progressCategory === '95% юқори' ? 'badge-success' : 'badge-warning';

        return `
          <tr>
            <td><strong>${site.code}</strong></td>
            <td>${site.name}</td>
            <td>${site.address || site.region}</td>
            <td>${site.coordinates || '-'}</td>
            <td>${site.objectType} (${site.size})</td>
            <td><span class="compliance-badge ${badgeStatus}">${site.status}</span></td>
            <td><span class="compliance-badge ${badgeProgress}">${site.progressCategory}</span></td>
            <td><strong>${score.installed}/12</strong> (${score.photos} сурат)</td>
            <td>
              <button class="btn btn-primary btn-sm" onclick="openInspectionModal(${site.id})">
                <i class="fa-solid fa-eye"></i> Ўрганиш
              </button>
            </td>
          </tr>
        `;
      }).join('')}
    </tbody>
  `;

  return table;
}

// Open Inspection Modal for 12 Positions
async function openInspectionModal(siteId) {
  const site = appState.sites.find(s => s.id === siteId);
  if (!site) return;

  appState.currentSite = site;
  appState.currentPosId = 'p1';

  document.getElementById('modalObjectCode').textContent = site.code;
  document.getElementById('modalObjectName').textContent = site.name;
  document.getElementById('modalObjectAddress').textContent = site.address || site.region;
  document.getElementById('modalObjectCoordinates').textContent = site.coordinates || '-';
  document.getElementById('modalObjectType').textContent = site.objectType;
  document.getElementById('modalObjectSize').textContent = site.size;

  const statusBadge = document.getElementById('modalObjectStatus');
  statusBadge.textContent = site.status;
  statusBadge.className = site.status === 'Жараёнда' ? 'badge badge-success' : 'badge badge-danger';

  const progBadge = document.getElementById('modalObjectProgress');
  progBadge.textContent = site.progressCategory;
  progBadge.className = site.progressCategory === '95% юқори' ? 'badge badge-success' : 'badge badge-warning';

  renderPosNavList();
  loadPositionDetails('p1');

  document.getElementById('inspectionModal').classList.add('active');
}

// Render Position Navigation Sidebar
function renderPosNavList() {
  const navList = document.getElementById('posNavList');
  navList.innerHTML = '';

  appState.positions.forEach(pos => {
    const posData = appState.currentSite.positions[pos.id] || { status: 'Талаб этилади' };
    const li = document.createElement('li');
    li.className = `pos-nav-item ${pos.id === appState.currentPosId ? 'active' : ''}`;
    li.onclick = () => loadPositionDetails(pos.id);

    let dotClass = 'dot-danger';
    if (posData.status === 'Ўрнатилди') dotClass = 'dot-success';
    else if (posData.status === 'Талаб этилмайди') dotClass = 'dot-secondary';

    const photosCount = posData.photos ? posData.photos.length : 0;

    li.innerHTML = `
      <span>${pos.title}</span>
      <div style="display: flex; align-items: center; gap: 6px;">
        ${photosCount > 0 ? `<span style="font-size:10px; opacity:0.8;"><i class="fa-solid fa-camera"></i> ${photosCount}</span>` : ''}
        <span class="pos-status-dot ${dotClass}"></span>
      </div>
    `;

    navList.appendChild(li);
  });
}

// Load Specific Position Details into Form
function loadPositionDetails(posId) {
  appState.currentPosId = posId;
  renderPosNavList();

  const posDef = appState.positions.find(p => p.id === posId);
  const posData = appState.currentSite.positions[posId] || { status: 'Талаб этилади', notes: '', photos: [] };

  document.getElementById('currentPosTitle').textContent = posDef ? posDef.title : posId;
  document.getElementById('currentPosDesc').textContent = posDef ? posDef.desc : '';

  // Select Radio
  const radios = document.getElementsByName('posStatus');
  radios.forEach(r => {
    r.checked = (r.value === posData.status);
  });

  document.getElementById('posNotes').value = posData.notes || '';
  document.getElementById('posInspector').value = posData.inspector || appState.currentSite.inspector || '';

  renderPosPhotoGallery(posData.photos || []);
}

// Render Photo Thumbnails inside Modal
function renderPosPhotoGallery(photos) {
  const gallery = document.getElementById('posPhotoGallery');
  gallery.innerHTML = '';

  photos.forEach((url, idx) => {
    const box = document.createElement('div');
    box.className = 'photo-thumb-box';

    box.innerHTML = `
      <img src="${url}" alt="Фото ${idx+1}" onclick="openLightbox('${url}', '${appState.currentSite.name} - ${appState.currentPosId}')">
      <button type="button" class="photo-thumb-delete" onclick="deletePhoto(${idx})"><i class="fa-solid fa-trash"></i></button>
    `;

    gallery.appendChild(box);
  });
}

// Upload Photo Handler (Netlify DataURL / API)
async function handleFileUpload(files) {
  if (!files || !files.length) return;

  for (let file of files) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Img = e.target.result;
      
      // Try API if available
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: base64Img,
            siteId: appState.currentSite.id,
            posId: appState.currentPosId
          })
        });
        const data = await res.json();
        if (data.success) {
          const posObj = appState.currentSite.positions[appState.currentPosId];
          if (!posObj.photos) posObj.photos = [];
          posObj.photos.push(data.url);
          saveNetlifySites();
          renderPosPhotoGallery(posObj.photos);
          renderPosNavList();
          return;
        }
      } catch (err) {}

      // Fallback DataURL for Netlify
      const posObj = appState.currentSite.positions[appState.currentPosId];
      if (!posObj.photos) posObj.photos = [];
      posObj.photos.push(base64Img);
      saveNetlifySites();
      renderPosPhotoGallery(posObj.photos);
      renderPosNavList();
    };
    reader.readAsDataURL(file);
  }
}

// Delete Photo
function deletePhoto(idx) {
  const posObj = appState.currentSite.positions[appState.currentPosId];
  if (posObj && posObj.photos) {
    posObj.photos.splice(idx, 1);
    saveNetlifySites();
    renderPosPhotoGallery(posObj.photos);
    renderPosNavList();
  }
}

// Open Lightbox Photo Viewer
function openLightbox(url, caption) {
  document.getElementById('lightboxImg').src = url;
  document.getElementById('lightboxCaption').textContent = caption;
  document.getElementById('lightboxModal').classList.add('active');
}

// Save Position Form Handler
async function handleSavePosition(e) {
  e.preventDefault();
  if (!appState.currentSite) return;

  const radios = document.getElementsByName('posStatus');
  let selectedStatus = 'Талаб этилади';
  radios.forEach(r => { if (r.checked) selectedStatus = r.value; });

  const notes = document.getElementById('posNotes').value;
  const inspector = document.getElementById('posInspector').value;
  const photos = appState.currentSite.positions[appState.currentPosId].photos || [];

  // Try API
  try {
    const res = await fetch(`/api/sites/${appState.currentSite.id}/position/${appState.currentPosId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: selectedStatus, notes, inspector, photos })
    });
    const data = await res.json();
    if (data.success) {
      appState.currentSite = data.site;
      const idx = appState.sites.findIndex(s => s.id === data.site.id);
      if (idx !== -1) appState.sites[idx] = data.site;
    }
  } catch (err) {
    // Netlify Fallback
    const posObj = appState.currentSite.positions[appState.currentPosId];
    posObj.status = selectedStatus;
    posObj.notes = notes;
    posObj.inspector = inspector;
    posObj.photos = photos;
    posObj.updatedAt = new Date().toISOString().split('T')[0];
    saveNetlifySites();
  }

  fetchDashboardStats();
  filterAndRenderSites();

  // Advance to next position
  const currentIdx = appState.positions.findIndex(p => p.id === appState.currentPosId);
  if (currentIdx < appState.positions.length - 1) {
    loadPositionDetails(appState.positions[currentIdx + 1].id);
  } else {
    alert('Барча 12 та позиция муваффақиятли сақланди!');
  }
}

// Save New / Edit Site
async function handleSaveSite(e) {
  e.preventDefault();
  const siteId = document.getElementById('siteEditId').value;
  
  const payload = {
    code: document.getElementById('siteCode').value,
    name: document.getElementById('siteName').value,
    objectType: document.getElementById('siteObjectType').value,
    region: document.getElementById('siteRegion').value,
    address: document.getElementById('siteAddress').value,
    coordinates: document.getElementById('siteCoordinates').value,
    size: document.getElementById('siteSize').value,
    status: document.getElementById('siteStatus').value,
    progressCategory: document.getElementById('siteProgressCategory').value,
    contractor: document.getElementById('siteContractor').value,
    inspector: document.getElementById('siteInspector').value
  };

  try {
    const url = siteId ? `/api/sites/${siteId}` : '/api/sites';
    const method = siteId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success) {
      document.getElementById('objectModal').classList.remove('active');
      await fetchSites();
      await fetchDashboardStats();
      renderRegionFilter();
      return;
    }
  } catch (err) {}

  // Netlify Fallback Save
  const newId = appState.sites.length > 0 ? Math.max(...appState.sites.map(s => s.id)) + 1 : 1;
  const posObj = {};
  appState.positions.forEach(p => {
    posObj[p.id] = { status: 'Талаб этилади', notes: '', photos: [], updatedAt: new Date().toISOString().split('T')[0] };
  });

  appState.sites.unshift({ id: newId, ...payload, positions: posObj });
  saveNetlifySites();
  document.getElementById('objectModal').classList.remove('active');
  fetchSites();
  fetchDashboardStats();
  renderRegionFilter();
}

// Formatted Corporate Excel Export Generator
function exportToExcelMultiSheet() {
  if (!appState.sites || !appState.sites.length) return;

  const workbook = XLSX.utils.book_new();
  const dateStr = new Date().toLocaleDateString('uz-UZ');

  // SHEET 1: MASTER SUMMARY
  const masterRows = [];
  masterRows.push(['ҚУРИЛИШ ОБЪЕКТЛАРИ ТЕКШИРУВ ВА МОНИТОРИНГ ЖАДВАЛИ (161 ОБЪЕКТ)']);
  masterRows.push([`Ҳисобот шакллантирилган сана: ${dateStr}`]);
  masterRows.push([`Жами объектлар: ${appState.sites.length} | Жараёнда: ${appState.sites.filter(s=>s.status==='Жараёнда').length} | Тўхтатилган: ${appState.sites.filter(s=>s.status==='Тўхтатилган').length}`]);
  masterRows.push([]);

  const masterHeaders = [
    '№', 'Шифр', 'Объект Номи', 'Ҳудуд', 'Манзил', 'Координата (GPS)', 
    'Объект Тури', 'Ҳажми', 'Ҳолати', 'Қурилиш Фоизи', 'Пудратчи Ташкилот', 
    'Масъул Текширувчи', 'Ўрнатилди', 'Суратлар'
  ];

  appState.positions.forEach(p => {
    masterHeaders.push(p.title);
  });

  masterRows.push(masterHeaders);

  appState.sites.forEach((site, idx) => {
    const score = getSiteScore(site);
    const row = [
      idx + 1,
      site.code,
      site.name,
      site.region,
      site.address || '',
      site.coordinates || '',
      site.objectType,
      site.size,
      site.status,
      site.progressCategory,
      site.contractor || '',
      site.inspector || '',
      `${score.installed}/12`,
      score.photos
    ];

    appState.positions.forEach(p => {
      const posData = site.positions[p.id] || { status: 'Талаб этилади', notes: '' };
      row.push(`${posData.status} ${posData.notes ? `[${posData.notes}]` : ''}`);
    });

    masterRows.push(row);
  });

  const masterWs = XLSX.utils.aoa_to_sheet(masterRows);

  const masterColWidths = [
    { wch: 5 }, { wch: 14 }, { wch: 38 }, { wch: 25 }, { wch: 32 }, { wch: 22 },
    { wch: 15 }, { wch: 12 }, { wch: 15 }, { wch: 16 }, { wch: 28 }, { wch: 22 },
    { wch: 14 }, { wch: 12 }
  ];

  appState.positions.forEach(() => {
    masterColWidths.push({ wch: 35 });
  });

  masterWs['!cols'] = masterColWidths;
  XLSX.utils.book_append_sheet(workbook, masterWs, '161_Жами_Объектлар');

  // INDIVIDUAL SHEETS PER OBJECT
  appState.sites.forEach(site => {
    const siteRows = [];
    const score = getSiteScore(site);

    siteRows.push(['ҚУРИЛИШ ОБЪЕКТИНИНГ ИНДИВИДУАЛ ТЕКШИРУВ ВА ФОТО-ҲИСОБОТ ВАРАҚАСИ']);
    siteRows.push([`Шифр: ${site.code} | Чоп этилган сана: ${dateStr}`]);
    siteRows.push([]);

    siteRows.push(['ОБЪЕКТ РЕКВИЗИТЛАРИ ВА АСОСИЙ КЎРСАТКИЧЛАРИ', '']);
    siteRows.push(['Объект номи:', site.name]);
    siteRows.push(['Манзил:', site.address || site.region]);
    siteRows.push(['GPS Координата:', site.coordinates || '-']);
    siteRows.push(['Объект тури:', site.objectType]);
    siteRows.push(['Ҳажми:', site.size]);
    siteRows.push(['Ҳолати:', site.status]);
    siteRows.push(['Қурилиш фоизи:', site.progressCategory]);
    siteRows.push(['Пудратчи ташкилот:', site.contractor || '-']);
    siteRows.push(['Масъул текширувчи:', site.inspector || '-']);
    siteRows.push(['Ўрнатилган позициялар сони:', `${score.installed} / 12 (${score.pct}%)`]);
    siteRows.push(['Юкланган фотосуратлар жами:', `${score.photos} та`]);
    siteRows.push([]);

    siteRows.push(['12 ТА ПОЗИЦИЯ БЎЙИЧА МУВОФИҚЛИК ҲОЛАТИ ВА ТЕКШИРУВ ХУЛОСАСИ', '', '', '', '']);
    siteRows.push(['№', 'Позиция (Текширув йўналиши)', 'Мақом', 'Текширувчи хулосаси ва изоҳлари', 'Суратлар', 'Сана']);

    appState.positions.forEach((p, pIdx) => {
      const posData = site.positions[p.id] || { status: 'Талаб этилади', notes: '', photos: [] };
      siteRows.push([
        pIdx + 1,
        p.title,
        posData.status,
        posData.notes || '-',
        posData.photos ? `${posData.photos.length} та` : '0 та',
        posData.updatedAt || dateStr
      ]);
    });

    const siteWs = XLSX.utils.aoa_to_sheet(siteRows);

    siteWs['!cols'] = [
      { wch: 5 },   // №
      { wch: 45 },  // Позиция номи
      { wch: 18 },  // Мақом
      { wch: 55 },  // Изоҳ
      { wch: 12 },  // Суратлар
      { wch: 14 }   // Сана
    ];

    const sheetName = site.code.replace(/[^a-zA-Z0-9-]/g, '');
    XLSX.utils.book_append_sheet(workbook, siteWs, sheetName);
  });

  const filename = `Qurilish_Nazorati_161_Formatted_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

// Trigger Excel Import
function triggerExcelImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx, .xls, .csv';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      if (data && data.length) {
        const sitesList = data.map((row, i) => ({
          code: row['Шифр'] || row['Code'] || `ТШҲҚ-${String(i+1).padStart(3, '0')}`,
          name: row['Объект Номи'] || row['Name'] || `Объект №${i+1}`,
          region: row['Ҳудуд'] || row['Region'] || 'Тошкент шаҳри',
          address: row['Манзил'] || '',
          coordinates: row['Координата'] || '',
          objectType: row['Объект Тури'] || 'Турар-жой',
          size: row['Ҳажми'] || 'Ўрта',
          status: row['Ҳолати'] || 'Жараёнда',
          progressCategory: row['Қурилиш Фоизи'] || '95% паст',
          contractor: row['Пудратчи'] || '',
          inspector: row['Текширувчи'] || ''
        }));

        try {
          const res = await fetch('/api/import-bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sitesList })
          });
          const resData = await res.json();
          if (resData.success) {
            alert(`${resData.count} та объект муваффақиятли импорт қилинди!`);
            await fetchSites();
            await fetchDashboardStats();
            return;
          }
        } catch (err) {}

        // Netlify Import Fallback
        sitesList.forEach((item, index) => {
          const newId = appState.sites.length > 0 ? Math.max(...appState.sites.map(s => s.id)) + 1 : index + 1;
          const posObj = {};
          appState.positions.forEach(p => {
            posObj[p.id] = { status: 'Талаб этилади', notes: '', photos: [], updatedAt: '' };
          });

          appState.sites.push({
            id: newId,
            ...item,
            positions: posObj
          });
        });

        saveNetlifySites();
        alert(`${sitesList.length} та объект муваффақиятли импорт қилинди!`);
        fetchSites();
        fetchDashboardStats();
      }
    };
    reader.readAsBinaryString(file);
  };
  input.click();
}

// Export Current Site PDF Report
function exportToPDF() {
  const site = appState.currentSite;
  if (!site) return;

  const pdfContainer = document.getElementById('pdfPrintContainer');
  pdfContainer.style.display = 'block';

  let photosHtml = '';
  appState.positions.forEach(p => {
    const posData = site.positions[p.id] || { photos: [] };
    if (posData.photos && posData.photos.length > 0) {
      photosHtml += `
        <div style="margin-top: 15px;">
          <h4 style="font-size:12px; margin-bottom: 5px;">${p.title} (${posData.status})</h4>
          <div class="pdf-photo-grid">
            ${posData.photos.map(url => `
              <div class="pdf-photo-item">
                <img src="${url}">
                <div>${posData.updatedAt || ''}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  });

  const score = getSiteScore(site);

  pdfContainer.innerHTML = `
    <div class="pdf-report-page">
      <div class="pdf-header">
        <h1>ҚУРИЛИШ ОБЪЕКТИ ТЕКШИРУВ ВА ФОТО-ҲИСОБОТИ</h1>
        <p>Шифр: <strong>${site.code}</strong> | Сана: ${new Date().toLocaleDateString('uz-UZ')}</p>
      </div>

      <table class="pdf-table">
        <tr>
          <th>Объект номи:</th>
          <td><strong>${site.name}</strong></td>
          <th>Объект тури:</th>
          <td>${site.objectType} (${site.size})</td>
        </tr>
        <tr>
          <th>Манзил:</th>
          <td>${site.address || site.region}</td>
          <th>Координата:</th>
          <td>${site.coordinates || '-'}</td>
        </tr>
        <tr>
          <th>Пудратчи:</th>
          <td>${site.contractor || '-'}</td>
          <th>Текширувчи:</th>
          <td>${site.inspector || '-'}</td>
        </tr>
        <tr>
          <th>Ҳолати:</th>
          <td><strong>${site.status}</strong></td>
          <th>Қурилиш фоизи:</th>
          <td><strong>${site.progressCategory}</strong></td>
        </tr>
      </table>

      <h3 style="font-size:14px; margin-top:20px; border-bottom:1px solid #ccc; padding-bottom:5px;">
        12 та позиция бўйича мувофиқлик жадвали (Ўрнатилди: ${score.installed}/12)
      </h3>

      <table class="pdf-table">
        <thead>
          <tr>
            <th style="width: 40%;">Позиция номи</th>
            <th style="width: 20%;">Мақом</th>
            <th>Текширувчи хулосаси / Изоҳ</th>
          </tr>
        </thead>
        <tbody>
          ${appState.positions.map(p => {
            const pData = site.positions[p.id] || { status: 'Талаб этилади', notes: '' };
            return `
              <tr>
                <td>${p.title}</td>
                <td><strong>${pData.status}</strong></td>
                <td>${pData.notes || '-'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      ${photosHtml ? `
        <h3 style="font-size:14px; margin-top:20px; border-bottom:1px solid #ccc; padding-bottom:5px;">
          Илова қилинган фото-ҳисоботлар
        </h3>
        ${photosHtml}
      ` : ''}
    </div>
  `;

  const opt = {
    margin: [10, 10, 10, 10],
    filename: `Foto_Hisobot_${site.code}_${new Date().toISOString().split('T')[0]}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  html2pdf().set(opt).from(pdfContainer).save().then(() => {
    pdfContainer.style.display = 'none';
  });
}

// Render Settings Inputs
function renderSettingsInputs() {
  const container = document.getElementById('posSettingsInputs');
  if (!container) return;
  container.innerHTML = '';

  appState.positions.forEach((pos, idx) => {
    const div = document.createElement('div');
    div.className = 'form-group';
    div.innerHTML = `
      <label>Позиция №${idx+1} номи:</label>
      <input type="text" id="setting_pos_${pos.id}" value="${pos.title}" required>
    `;
    container.appendChild(div);
  });
}

// Handle Save Settings
async function handleSaveSettings(e) {
  e.preventDefault();
  const newPositions = appState.positions.map(p => {
    const val = document.getElementById(`setting_pos_${p.id}`).value;
    return { ...p, title: val };
  });

  try {
    const res = await fetch('/api/positions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ positions: newPositions })
    });
    const data = await res.json();
    if (data.success) {
      appState.positions = data.positions;
    }
  } catch (err) {
    appState.positions = newPositions;
    localStorage.setItem('qn_positions', JSON.stringify(newPositions));
  }

  renderPosDefectFilter();
  renderPositionsGrid();
  if (appState.currentSite) renderPosNavList();
  alert('12 та позиция номлари муваффақиятли янгиланди!');
}
