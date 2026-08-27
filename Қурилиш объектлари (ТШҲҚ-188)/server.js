const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const os = require('os');

const PORT = process.env.PORT || 5050;
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const DB_FILE = path.join(DATA_DIR, 'database.json');

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Get Server Local Network IPv4 Address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const localIP = getLocalIP();

// Exact 12 Inspection Positions required by user
const defaultPositions = [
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

// Initial Seed generator for 161 objects
function generateSeedData() {
  const regions = [
    'Тошкент ш., Юнусобод т.', 'Тошкент ш., Чилонзор т.', 'Тошкент ш., Мирзо Улуғбек т.',
    'Тошкент ш., Яккасарой т.', 'Тошкент ш., Шайхонтоҳур т.', 'Тошкент ш., Сергели т.',
    'Тошкент ш., Миробод т.', 'Тошкент ш., Яшнобод т.', 'Тошкент ш., Олмазор т.', 'Тошкент ш., Учтепа т.'
  ];

  const objectTypes = ['Турар-жой', 'Ижтимоий', 'Нотурар'];
  const sizes = ['Катта', 'Ўрта', 'Кичик'];

  const contractors = [
    'ООО "Grand Stroy Build"', 'ООО "УзҚурилишМонтаж"', 'ООО "Orient Construction"',
    'ООО "Toshkent Inshoot"', 'ООО "Evro Stroy Trans"', 'ООО "Apex Building Group"'
  ];

  const inspectors = [
    'Элёр Саидкамолов', 'Жаҳонгир Аҳмедов', 'Шоҳруҳ Раҳимов', 
    'Сардор Олимов', 'Акмал Каримов', 'Улуғбек Ҳасанов'
  ];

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
    const lat = (41.28 + (i * 0.001)).toFixed(6);
    const lng = (69.24 + (i * 0.001)).toFixed(6);

    const positionsObj = {};

    defaultPositions.forEach((pos, idx) => {
      let pStatus = 'Ўрнатилди';
      if ((i + idx) % 5 === 0) {
        pStatus = 'Талаб этилади';
      } else if ((i + idx) % 9 === 0) {
        pStatus = 'Талаб этилмайди';
      }

      positionsObj[pos.id] = {
        status: pStatus,
        notes: pStatus === 'Талаб этилади' 
          ? `${pos.title} бўйича камчилик мавжуд, ўрнатиш талаб этилади.` 
          : (pStatus === 'Ўрнатилди' ? 'Тўлиқ ўрнатилган ва талабга жавоб беради.' : 'Ушбу объектда талаб этилмайди.'),
        photos: [],
        updatedAt: new Date(Date.now() - Math.floor(Math.random() * 10 * 86400000)).toISOString().split('T')[0],
        inspector: inspector
      };
    });

    sites.push({
      id: i,
      code: code,
      name: name,
      region: reg,
      address: `${reg}, Кўча №${i}, ${i * 2}-уй`,
      coordinates: `${lat}, ${lng}`,
      objectType: objType,
      size: size,
      status: status,
      progressCategory: progress,
      contractor: contractor,
      inspector: inspector,
      positions: positionsObj,
      createdAt: new Date().toISOString()
    });
  }

  return {
    positions: defaultPositions,
    sites: sites
  };
}

// Read database
function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initialData = generateSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
    return initialData;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    const initialData = generateSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
    return initialData;
  }
}

// Write database
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// MIME types
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// HTTP Server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // API Endpoints
  if (pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json; charset=UTF-8');
    const db = readDB();

    // GET /api/server-info
    if (pathname === '/api/server-info' && method === 'GET') {
      return res.end(JSON.stringify({
        success: true,
        localIP: localIP,
        port: PORT,
        lanUrl: `http://${localIP}:${PORT}`,
        localUrl: `http://localhost:${PORT}`
      }));
    }

    // GET /api/positions
    if (pathname === '/api/positions' && method === 'GET') {
      return res.end(JSON.stringify({ success: true, positions: db.positions }));
    }

    // PUT /api/positions
    if (pathname === '/api/positions' && method === 'PUT') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const { positions } = JSON.parse(body);
          if (Array.isArray(positions)) {
            db.positions = positions;
            writeDB(db);
            return res.end(JSON.stringify({ success: true, positions: db.positions }));
          }
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, message: 'Формат нотўғри' }));
        } catch (e) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, message: e.message }));
        }
      });
      return;
    }

    // GET /api/sites
    if (pathname === '/api/sites' && method === 'GET') {
      const q = (parsedUrl.query.q || '').toLowerCase();
      const statusFilter = parsedUrl.query.status || '';
      const objectTypeFilter = parsedUrl.query.objectType || '';
      const sizeFilter = parsedUrl.query.size || '';
      const progressFilter = parsedUrl.query.progressCategory || '';
      const posDefectFilter = parsedUrl.query.posDefect || '';

      let filtered = db.sites;

      if (q) {
        filtered = filtered.filter(s => 
          s.name.toLowerCase().includes(q) || 
          s.code.toLowerCase().includes(q) ||
          s.region.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.contractor.toLowerCase().includes(q) ||
          s.inspector.toLowerCase().includes(q)
        );
      }

      if (statusFilter) filtered = filtered.filter(s => s.status === statusFilter);
      if (objectTypeFilter) filtered = filtered.filter(s => s.objectType === objectTypeFilter);
      if (sizeFilter) filtered = filtered.filter(s => s.size === sizeFilter);
      if (progressFilter) filtered = filtered.filter(s => s.progressCategory === progressFilter);
      if (posDefectFilter) {
        filtered = filtered.filter(s => s.positions[posDefectFilter] && s.positions[posDefectFilter].status === 'Талаб этилади');
      }

      return res.end(JSON.stringify({
        success: true,
        total: db.sites.length,
        count: filtered.length,
        sites: filtered
      }));
    }

    // GET /api/sites/:id
    const siteIdMatch = pathname.match(/^\/api\/sites\/(\d+)$/);
    if (siteIdMatch && method === 'GET') {
      const siteId = parseInt(siteIdMatch[1], 10);
      const site = db.sites.find(s => s.id === siteId);
      if (!site) {
        res.writeHead(404);
        return res.end(JSON.stringify({ success: false, message: 'Объект топилмади' }));
      }
      return res.end(JSON.stringify({ success: true, site: site, positions: db.positions }));
    }

    // POST /api/sites (Add new site)
    if (pathname === '/api/sites' && method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const siteData = JSON.parse(body);
          const newId = db.sites.length > 0 ? Math.max(...db.sites.map(s => s.id)) + 1 : 1;
          const code = siteData.code || `ТШҲҚ-${String(newId).padStart(3, '0')}`;
          
          const positionsObj = {};
          db.positions.forEach(pos => {
            positionsObj[pos.id] = {
              status: 'Талаб этилади',
              notes: '',
              photos: [],
              updatedAt: new Date().toISOString().split('T')[0],
              inspector: siteData.inspector || ''
            };
          });

          const newSite = {
            id: newId,
            code: code,
            name: siteData.name || `Янги объект №${newId}`,
            region: siteData.region || 'Тошкент шаҳри',
            address: siteData.address || '',
            coordinates: siteData.coordinates || '',
            objectType: siteData.objectType || 'Турар-жой',
            size: siteData.size || 'Ўрта',
            status: siteData.status || 'Жараёнда',
            progressCategory: siteData.progressCategory || '95% паст',
            contractor: siteData.contractor || '',
            inspector: siteData.inspector || '',
            positions: positionsObj,
            createdAt: new Date().toISOString()
          };

          db.sites.unshift(newSite);
          writeDB(db);
          return res.end(JSON.stringify({ success: true, site: newSite }));
        } catch (e) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, message: e.message }));
        }
      });
      return;
    }

    // PUT /api/sites/:id (Update main site details)
    if (siteIdMatch && method === 'PUT') {
      const siteId = parseInt(siteIdMatch[1], 10);
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const index = db.sites.findIndex(s => s.id === siteId);
          if (index === -1) {
            res.writeHead(404);
            return res.end(JSON.stringify({ success: false, message: 'Объект топилмади' }));
          }
          const updates = JSON.parse(body);
          db.sites[index] = { ...db.sites[index], ...updates };
          writeDB(db);
          return res.end(JSON.stringify({ success: true, site: db.sites[index] }));
        } catch (e) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, message: e.message }));
        }
      });
      return;
    }

    // DELETE /api/sites/:id
    if (siteIdMatch && method === 'DELETE') {
      const siteId = parseInt(siteIdMatch[1], 10);
      const index = db.sites.findIndex(s => s.id === siteId);
      if (index === -1) {
        res.writeHead(404);
        return res.end(JSON.stringify({ success: false, message: 'Объект топилмади' }));
      }
      db.sites.splice(index, 1);
      writeDB(db);
      return res.end(JSON.stringify({ success: true, message: 'Объект ўчирилди' }));
    }

    // PUT /api/sites/:id/position/:posId (Update position compliance info & photos)
    const posMatch = pathname.match(/^\/api\/sites\/(\d+)\/position\/(p\d+)$/);
    if (posMatch && method === 'PUT') {
      const siteId = parseInt(posMatch[1], 10);
      const posId = posMatch[2];
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const site = db.sites.find(s => s.id === siteId);
          if (!site) {
            res.writeHead(404);
            return res.end(JSON.stringify({ success: false, message: 'Объект топилмади' }));
          }

          const { status, notes, inspector, photos } = JSON.parse(body);
          if (!site.positions[posId]) {
            site.positions[posId] = { status: 'Талаб этилади', notes: '', photos: [], updatedAt: '' };
          }

          if (status !== undefined) site.positions[posId].status = status;
          if (notes !== undefined) site.positions[posId].notes = notes;
          if (inspector !== undefined) site.positions[posId].inspector = inspector;
          if (photos !== undefined) site.positions[posId].photos = photos;
          site.positions[posId].updatedAt = new Date().toISOString().split('T')[0];

          writeDB(db);
          return res.end(JSON.stringify({ success: true, site: site }));
        } catch (e) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, message: e.message }));
        }
      });
      return;
    }

    // POST /api/upload (Upload Photo as Base64)
    if (pathname === '/api/upload' && method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const { image, siteId, posId } = JSON.parse(body);
          if (!image) {
            res.writeHead(400);
            return res.end(JSON.stringify({ success: false, message: 'Расм юкланмади' }));
          }

          const matches = image.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
          if (!matches) {
            res.writeHead(400);
            return res.end(JSON.stringify({ success: false, message: 'Нотоғри расм формати' }));
          }

          const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
          const base64Data = matches[2];
          const filename = `photo_${siteId}_${posId}_${Date.now()}.${ext}`;
          const filePath = path.join(UPLOADS_DIR, filename);

          fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

          const photoUrl = `/uploads/${filename}`;
          
          if (siteId && posId) {
            const site = db.sites.find(s => s.id === parseInt(siteId, 10));
            if (site && site.positions[posId]) {
              if (!site.positions[posId].photos) site.positions[posId].photos = [];
              site.positions[posId].photos.push(photoUrl);
              writeDB(db);
            }
          }

          return res.end(JSON.stringify({ success: true, url: photoUrl }));
        } catch (e) {
          res.writeHead(500);
          return res.end(JSON.stringify({ success: false, message: e.message }));
        }
      });
      return;
    }

    // GET /api/dashboard-stats
    if (pathname === '/api/dashboard-stats' && method === 'GET') {
      const sites = db.sites;
      const totalSites = sites.length;
      
      const stats = {
        total: totalSites,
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

      db.positions.forEach(pos => {
        stats.positionStats[pos.id] = {
          title: pos.title,
          installed: 0,
          required: 0,
          notRequired: 0,
          photosCount: 0
        };
      });

      sites.forEach(site => {
        Object.keys(site.positions || {}).forEach(posId => {
          if (stats.positionStats[posId]) {
            const p = site.positions[posId];
            if (p.status === 'Ўрнатилди') stats.positionStats[posId].installed++;
            else if (p.status === 'Талаб этилади') stats.positionStats[posId].required++;
            else if (p.status === 'Талаб этилмайди') stats.positionStats[posId].notRequired++;

            if (p.photos && p.photos.length > 0) {
              stats.positionStats[posId].photosCount += p.photos.length;
            }
          }
        });
      });

      return res.end(JSON.stringify({ success: true, stats: stats }));
    }

    res.writeHead(404);
    return res.end(JSON.stringify({ success: false, message: 'АПИ йўли топилмади' }));
  }

  // Static File Server
  let filePath = path.join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
  
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(__dirname, 'public', 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        return res.end('Server Error');
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`=======================================================`);
  console.log(` 🏗️  ҚУРИЛИШ НАЗОРАТИ ВА МОНИТОРИНГ ТИЗИМИ (161 ОБЪЕКТ)`);
  console.log(`=======================================================`);
  console.log(` Server URL (Local):  http://localhost:${PORT}`);
  console.log(` LAN Access (Wi-Fi):  http://${localIP}:${PORT}`);
  console.log(`=======================================================`);
});
