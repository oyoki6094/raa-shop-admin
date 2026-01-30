const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const QRCode = require('qrcode');
const cors = require('cors');

// --- AJOUT SUPABASE ---
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(
  process.env.SUPABASE_URL, // Colle ici ton URL Supabase
  process.env.SUPABASE_KEY  // Colle ici ta clé API Supabase
);
// --- FIN AJOUT SUPABASE ---

const app = express();
const PORT = 3000;

app.use(cors());
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/images', express.static(path.join(__dirname, 'public/images')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'oyoki-raa-shop-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'public/uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.random().toString(36).substr(2, 9) + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { files: 20, fileSize: 10 * 1024 * 1024 } });

const dataDir = path.join(__dirname, 'data');
const usersFile = path.join(dataDir, 'users.json');
const categoriesFile = path.join(dataDir, 'categories.json');
const productsFile = path.join(dataDir, 'products.json');
const statsFile = path.join(dataDir, 'stats.json');
const settingsFile = path.join(dataDir, 'settings.json');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
if (!fs.existsSync(path.join(__dirname, 'public/uploads'))) fs.mkdirSync(path.join(__dirname, 'public/uploads'), { recursive: true });
if (!fs.existsSync(path.join(__dirname, 'public/images'))) fs.mkdirSync(path.join(__dirname, 'public/images'), { recursive: true });
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]');
if (!fs.existsSync(categoriesFile)) fs.writeFileSync(categoriesFile, '[]');
if (!fs.existsSync(productsFile)) fs.writeFileSync(productsFile, '[]');
if (!fs.existsSync(statsFile)) fs.writeFileSync(statsFile, JSON.stringify({ views: 0, clicks: 0, history: [] }));
if (!fs.existsSync(settingsFile)) fs.writeFileSync(settingsFile, JSON.stringify({ phone: '+237659930784', shopName: 'RA.a shop', slogan: 'L\'élégance à chaque pas', email: '', address: '', hours: '' }));

const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJSON = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

const requireAuth = (req, res, next) => {
  if (req.session.userId) return next();
  res.redirect('/login');
};

app.get('/', (req, res) => res.redirect('/login'));

// --------------------- LOGIN / REGISTER ---------------------
app.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/dashboard');
  res.render('login');
});

app.post('/login', (req, res) => {
  const { identifier, password } = req.body;
  const users = readJSON(usersFile);
  const user = users.find(u => u.email === identifier || u.phone === identifier);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.json({ success: false, message: 'Identifiant ou mot de passe incorrect' });
  }
  req.session.userId = user.id;
  res.json({ success: true });
});

app.get('/register', (req, res) => res.render('register'));

app.post('/register', (req, res) => {
  const { nickname, email, password, phone } = req.body;
  const users = readJSON(usersFile);
  if (users.find(u => u.email === email || u.phone === phone)) {
    return res.json({ success: false, message: 'Email ou numéro déjà utilisé' });
  }
  const newUser = { id: Date.now().toString(), nickname, email, phone, password: bcrypt.hashSync(password, 10), createdAt: new Date().toISOString() };
  users.push(newUser);
  writeJSON(usersFile, users);
  res.json({ success: true, message: '✅ Compte créé avec succès' });
});

app.get('/forgot-password', (req, res) => res.render('forgot-password'));

app.post('/forgot-password', (req, res) => {
  const { phone } = req.body;
  const users = readJSON(usersFile);
  const user = users.find(u => u.phone === phone);
  if (!user) return res.json({ success: false, message: 'Numéro non trouvé' });
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  user.resetCode = code;
  user.resetExpiry = Date.now() + 600000;
  writeJSON(usersFile, users);
  console.log(`\n📱 CODE: ${code}\n`);
  res.json({ success: true, userId: user.id, code });
});

app.post('/verify-code', (req, res) => {
  const { userId, code } = req.body;
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === userId);
  if (!user || user.resetCode !== code || Date.now() > user.resetExpiry) {
    return res.json({ success: false, message: 'Code invalide ou expiré' });
  }
  res.json({ success: true });
});

app.post('/reset-password', (req, res) => {
  const { userId, newPassword } = req.body;
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === userId);
  if (!user) return res.json({ success: false });
  user.password = bcrypt.hashSync(newPassword, 10);
  delete user.resetCode;
  delete user.resetExpiry;
  writeJSON(usersFile, users);
  res.json({ success: true, message: 'Mot de passe réinitialisé' });
});

app.post('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// --------------------- DASHBOARD ---------------------
app.get('/dashboard', requireAuth, (req, res) => {
  const categories = readJSON(categoriesFile);
  const products = readJSON(productsFile);
  const stats = readJSON(statsFile);
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === req.session.userId);
  const recentProducts = products.slice(-5).reverse();
  res.render('dashboard', { user, categories, products, stats, recentProducts });
});

// --------------------- CATEGORIES ---------------------
app.get('/categories', requireAuth, (req, res) => {
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === req.session.userId);
  const categories = readJSON(categoriesFile);
  const products = readJSON(productsFile);
  const categoriesWithCount = categories.map(cat => ({ ...cat, productCount: products.filter(p => p.categoryId === cat.id).length }));
  res.render('categories', { user, categories: categoriesWithCount });
});

app.post('/categories', requireAuth, (req, res) => {
  const categories = readJSON(categoriesFile);
  const newCategory = { id: Date.now().toString(), name: req.body.name, coverImage: '', createdAt: new Date().toISOString() };
  categories.push(newCategory);
  writeJSON(categoriesFile, categories);
  res.json({ success: true });
});

app.put('/categories/:id', requireAuth, (req, res) => {
  const categories = readJSON(categoriesFile);
  const index = categories.findIndex(c => c.id === req.params.id);
  if (index !== -1) {
    categories[index].name = req.body.name;
    writeJSON(categoriesFile, categories);
    res.json({ success: true });
  } else {
    res.json({ success: false });
  }
});

app.delete('/categories/:id', requireAuth, (req, res) => {
  let categories = readJSON(categoriesFile);
  let products = readJSON(productsFile);
  const categoryProducts = products.filter(p => p.categoryId === req.params.id);
  categoryProducts.forEach(p => {
    if (p.images && Array.isArray(p.images)) {
      p.images.forEach(img => {
        const imgPath = path.join(__dirname, 'public', img);
        if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
      });
    }
  });
  products = products.filter(p => p.categoryId !== req.params.id);
  categories = categories.filter(c => c.id !== req.params.id);
  writeJSON(categoriesFile, categories);
  writeJSON(productsFile, products);
  res.json({ success: true });
});

// --------------------- PRODUCTS ---------------------
app.get('/products', requireAuth, (req, res) => {
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === req.session.userId);
  const categories = readJSON(categoriesFile);
  const products = readJSON(productsFile);
  res.render('products', { user, categories, products });
});

app.post('/products', requireAuth, upload.array('images', 20), async (req, res) => {
  try {
    let imagePaths = [];
    if (req.files && req.files.length > 0) {
      imagePaths = req.files.map(file => '/uploads/' + file.filename);
    }
    if (req.body.imageUrls) {
      const urls = req.body.imageUrls.split('\n').filter(u => u.trim());
      for (const url of urls) {
        if (url.trim()) {
          try {
            const response = await axios.get(url.trim(), { responseType: 'arraybuffer', timeout: 15000, maxContentLength: 10 * 1024 * 1024 });
            const filename = Date.now() + '-' + Math.random().toString(36).substr(2, 9) + '.jpg';
            const filepath = path.join(__dirname, 'public/uploads', filename);
            fs.writeFileSync(filepath, response.data);
            imagePaths.push('/uploads/' + filename);
          } catch (err) {
            console.error('Erreur download:', err.message);
          }
        }
      }
    }
    const products = readJSON(productsFile);
    const newProduct = {
      id: Date.now().toString(),
      name: req.body.name,
      price: parseInt(req.body.price, 10),
      categoryId: req.body.categoryId,
      images: imagePaths,
      mainImage: imagePaths[0] || '',
      stock: parseInt(req.body.stock, 10) || 0,
      promo: req.body.promo ? parseInt(req.body.promo, 10) : null,
      views: 0,
      createdAt: new Date().toISOString()
    };
    products.push(newProduct);
    writeJSON(productsFile, products);
    res.json({ success: true, product: newProduct });
  } catch (err) {
    console.error('Erreur:', err);
    res.json({ success: false, message: err.message });
  }
});

// --------------------- UPDATE / DELETE PRODUCTS ---------------------
app.put('/products/:id', requireAuth, upload.array('images', 20), async (req, res) => {
  try {
    const products = readJSON(productsFile);
    const index = products.findIndex(p => p.id === req.params.id);
    if (index !== -1) {
      let imagePaths = products[index].images || [];
      if (req.files && req.files.length > 0) {
        const newImages = req.files.map(file => '/uploads/' + file.filename);
        imagePaths = [...imagePaths, ...newImages];
      }
      if (req.body.imageUrls) {
        const urls = req.body.imageUrls.split('\n').filter(u => u.trim());
        for (const url of urls) {
          if (url.trim()) {
            try {
              const response = await axios.get(url.trim(), { responseType: 'arraybuffer', timeout: 15000 });
              const filename = Date.now() + '-' + Math.random().toString(36).substr(2, 9) + '.jpg';
              const filepath = path.join(__dirname, 'public/uploads', filename);
              fs.writeFileSync(filepath, response.data);
              imagePaths.push('/uploads/' + filename);
            } catch (err) {
              console.error('Erreur:', err.message);
            }
          }
        }
      }
      products[index] = {
        ...products[index],
        name: req.body.name,
        price: parseInt(req.body.price, 10),
        categoryId: req.body.categoryId,
        images: imagePaths,
        mainImage: imagePaths[0] || products[index].mainImage,
        stock: parseInt(req.body.stock, 10) || 0,
        promo: req.body.promo ? parseInt(req.body.promo, 10) : null
      };
      writeJSON(productsFile, products);
      res.json({ success: true });
    } else {
      res.json({ success: false });
    }
  } catch (err) {
    console.error('Erreur:', err);
    res.json({ success: false, message: err.message });
  }
});

app.delete('/products/:id', requireAuth, (req, res) => {
  let products = readJSON(productsFile);
  const product = products.find(p => p.id === req.params.id);
  if (product && product.images) {
    product.images.forEach(img => {
      const imgPath = path.join(__dirname, 'public', img);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    });
  }
  products = products.filter(p => p.id !== req.params.id);
  writeJSON(productsFile, products);
  res.json({ success: true });
});

// --------------------- QR CODES ---------------------
app.post('/products/:id/qr', requireAuth, async (req, res) => {
  const products = readJSON(productsFile);
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.json({ success: false });
  const url = `http://localhost:8080/product.html?id=${product.id}`;
  try {
    const qrCode = await QRCode.toDataURL(url);
    res.json({ success: true, qrCode });
  } catch (err) {
    res.json({ success: false });
  }
});

// --------------------- SETTINGS ---------------------
app.get('/settings', requireAuth, (req, res) => {
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === req.session.userId);
  const settings = readJSON(settingsFile);
  res.render('settings', { user, settings });
});

app.post('/settings', requireAuth, (req, res) => {
  const settings = readJSON(settingsFile);
  Object.assign(settings, req.body);
  writeJSON(settingsFile, settings);
  res.json({ success: true });
});

app.get('/about', requireAuth, (req, res) => {
  const users = readJSON(usersFile);
  const user = users.find(u => u.id === req.session.userId);
  res.render('about', { user });
});

// --------------------- API ---------------------
app.get('/api/categories', (req, res) => {
  const categories = readJSON(categoriesFile);
  const products = readJSON(productsFile);
  const categoriesWithProducts = categories.map(cat => {
    const catProducts = products.filter(p => p.categoryId === cat.id);
    return { ...cat, products: catProducts.slice(0, 3).map(p => ({ ...p, image: p.mainImage || (p.images && p.images[0]) || '' })), totalProducts: catProducts.length };
  });
  res.json(categoriesWithProducts);
});

app.get('/api/products/:categoryId', (req, res) => {
  const products = readJSON(productsFile);
  const categoryProducts = products.filter(p => p.categoryId === req.params.categoryId).map(p => ({ ...p, image: p.mainImage || (p.images && p.images[0]) || '' }));
  res.json(categoryProducts);
});

app.get('/api/product/:id', (req, res) => {
  const products = readJSON(productsFile);
  const product = products.find(p => p.id === req.params.id);
  if (product) {
    product.views = (product.views || 0) + 1;
    writeJSON(productsFile, products);
    if (!product.mainImage && product.images && product.images.length > 0) product.mainImage = product.images[0];
    if (!product.images) product.images = product.mainImage ? [product.mainImage] : [];
  }
  res.json(product || {});
});

app.get('/api/settings', (req, res) => {
  res.json(readJSON(settingsFile));
});

app.post('/api/stats/view', (req, res) => {
  const stats = readJSON(statsFile);
  stats.views = (stats.views || 0) + 1;
  writeJSON(statsFile, stats);
  res.json({ success: true });
});

// --------------------- LISTEN ---------------------
app.listen(PORT, () => {
  console.log(`\n✅ Admin: http://localhost:${PORT}`);
  console.log(`🌐 Public: http://localhost:8080\n`);
});