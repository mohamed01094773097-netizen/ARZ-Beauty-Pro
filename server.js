const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'CHANGE-ME-ARZ-2026';
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]');
if (!fs.existsSync(PRODUCTS_FILE)) fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([
  { id: 1, name: 'مجموعة عناية بالبشرة', price: 0, currency: 'EGP', category: 'العناية بالبشرة', description: 'أضيفي وصف المنتج ومكوناته وتعليمات الاستخدام قبل النشر.', image: '', active: true },
  { id: 2, name: 'مجموعة العناية بالشعر', price: 0, currency: 'EGP', category: 'العناية بالشعر', description: 'أضيفي وصف المنتج ومكوناته وتعليمات الاستخدام قبل النشر.', image: '', active: true },
  { id: 3, name: 'مجموعة العناية بالجسم', price: 0, currency: 'EGP', category: 'العناية بالجسم', description: 'أضيفي وصف المنتج ومكوناته وتعليمات الاستخدام قبل النشر.', image: '', active: true }
], null, 2));
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));
const adminOnly = (req, res, next) => {
  const supplied = String(req.headers['x-admin-password'] || '');
  const a = Buffer.from(supplied); const b = Buffer.from(ADMIN_PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'كلمة مرور الإدارة غير صحيحة.' });
  next();
};
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/products', (_req, res) => res.json(read(PRODUCTS_FILE).filter(p => p.active !== false)));
app.post('/api/orders', (req, res) => {
  const { name, phone, address, country, items } = req.body || {};
  if (![name, phone, address, country].every(v => typeof v === 'string' && v.trim()) || !Array.isArray(items) || !items.length) return res.status(400).json({ error: 'يرجى إدخال بيانات العميل والعنوان واختيار منتج واحد على الأقل.' });
  if (name.trim().length > 100 || phone.trim().length > 30 || address.trim().length > 500) return res.status(400).json({ error: 'بعض البيانات أطول من الحد المسموح.' });
  const products = read(PRODUCTS_FILE);
  const cleanItems = [];
  for (const item of items) {
    const product = products.find(p => p.id === Number(item.productId) && p.active !== false);
    const quantity = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));
    if (!product) return res.status(400).json({ error: 'أحد المنتجات لم يعد متاحاً. حدّث الصفحة وحاول مجدداً.' });
    cleanItems.push({ productId: product.id, name: product.name, price: Number(product.price) || 0, currency: product.currency || 'EGP', quantity });
  }
  const total = cleanItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orders = read(ORDERS_FILE);
  const order = { id: `ARZ-${Date.now()}`, createdAt: new Date().toISOString(), name: name.trim(), phone: phone.trim(), address: address.trim(), country: country.trim(), items: cleanItems, total, currency: cleanItems[0].currency, payment: 'cash_on_delivery', status: 'new' };
  orders.unshift(order); write(ORDERS_FILE, orders);
  res.status(201).json({ message: 'تم استلام طلبك بنجاح. سنتواصل معك لتأكيده.', orderId: order.id });
});
app.get('/admin', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.post('/api/admin/login', adminOnly, (_req, res) => res.json({ success: true }));
app.get('/api/admin/orders', adminOnly, (_req, res) => res.json(read(ORDERS_FILE)));
app.put('/api/admin/orders/:id/status', adminOnly, (req, res) => {
  const allowed = ['new', 'processing', 'shipped', 'completed', 'cancelled'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) return res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
  const orders = read(ORDERS_FILE); const order = orders.find(o => String(o.id) === String(req.params.id));
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود.' });
  order.status = status; write(ORDERS_FILE, orders); res.json({ success: true, order });
});
app.get('/api/admin/products', adminOnly, (_req, res) => res.json(read(PRODUCTS_FILE)));
app.post('/api/admin/products', adminOnly, (req, res) => {
  const { name, price, currency, category, description, image, active } = req.body || {};
  if (![name, category, description].every(v => typeof v === 'string' && v.trim()) || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: 'أدخل اسم المنتج والقسم والوصف وسعراً صحيحاً.' });
  const products = read(PRODUCTS_FILE); const product = { id: Math.max(0, ...products.map(p => Number(p.id) || 0)) + 1, name: name.trim(), price: Number(price), currency: String(currency || 'EGP'), category: category.trim(), description: description.trim(), image: String(image || '').trim(), active: active !== false };
  products.push(product); write(PRODUCTS_FILE, products); res.status(201).json(product);
});
app.put('/api/admin/products/:id', adminOnly, (req, res) => {
  const products = read(PRODUCTS_FILE); const p = products.find(x => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'المنتج غير موجود.' });
  const { name, price, currency, category, description, image, active } = req.body || {};
  if (![name, category, description].every(v => typeof v === 'string' && v.trim()) || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: 'بيانات المنتج غير مكتملة أو السعر غير صحيح.' });
  Object.assign(p, { name: name.trim(), price: Number(price), currency: String(currency || 'EGP'), category: category.trim(), description: description.trim(), image: String(image || '').trim(), active: active !== false });
  write(PRODUCTS_FILE, products); res.json(p);
});
app.delete('/api/admin/products/:id', adminOnly, (req, res) => {
  const products = read(PRODUCTS_FILE); const next = products.filter(p => p.id !== Number(req.params.id));
  if (next.length === products.length) return res.status(404).json({ error: 'المنتج غير موجود.' });
  write(PRODUCTS_FILE, next); res.json({ success: true });
});
app.get('/health', (_req, res) => res.json({ ok: true, store: 'ARZ' }));
app.listen(PORT, '0.0.0.0', () => console.log(`ARZ is running on port ${PORT}`));
