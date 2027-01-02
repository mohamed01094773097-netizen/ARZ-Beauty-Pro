const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ARZStore2026';
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]');
app.use(express.json({ limit: '100kb' }));
app.use(express.static(__dirname));
const products = [
  { id: 1, name: 'مجموعة عناية بالبشرة', nameEn: 'Skin care set', price: 99, currency: 'SAR', category: 'العناية بالبشرة', description: 'منتج تجريبي — استبدله ببيانات المورد الفعلية.' },
  { id: 2, name: 'مجموعة العناية بالشعر', nameEn: 'Hair care set', price: 79, currency: 'SAR', category: 'العناية بالشعر', description: 'منتج تجريبي — استبدله ببيانات المورد الفعلية.' },
  { id: 3, name: 'مجموعة العناية بالجسم', nameEn: 'Body care set', price: 69, currency: 'AED', category: 'العناية بالجسم', description: 'منتج تجريبي — استبدله ببيانات المورد الفعلية.' },
  { id: 4, name: 'طقم فرش مكياج 20 قطعة – وردي', nameEn: '20-Piece Pink Makeup Brush Set', price: 24.29, currency: 'AED', category: 'أدوات التجميل', description: 'مجموعة فرش مكياج متنوعة باللون الوردي، مناسبة لتوزيع ودمج مستحضرات المكياج. اللون: PINK. السعر المعروض مبدئي ويحتاج تأكيد تكلفة الشحن قبل استقبال طلبات فعلية.', image: '/products/makeup-brush-set-pink.jpg' }
];
app.get('/api/products', (_req, res) => res.json(products));
app.post('/api/orders', (req, res) => {
  const { name, phone, address, country, items } = req.body || {};
  if (![name, phone, address, country].every(v => typeof v === 'string' && v.trim()) || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'يرجى إدخال الاسم والهاتف والعنوان والدولة والمنتجات.' });
  }
  const cleanItems = items.map(x => ({ productId: Number(x.productId), quantity: Math.max(1, Math.min(20, Number(x.quantity) || 1)) }))
    .filter(x => products.some(p => p.id === x.productId));
  if (!cleanItems.length) return res.status(400).json({ error: 'المنتجات غير صالحة.' });
  const all = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  const order = { id: `ARZ-${Date.now()}`, createdAt: new Date().toISOString(), name: name.trim(), phone: phone.trim(), address: address.trim(), country: country.trim(), items: cleanItems, payment: 'cash_on_delivery', status: 'new' };
  all.unshift(order); fs.writeFileSync(ORDERS_FILE, JSON.stringify(all, null, 2));
  res.status(201).json({ message: 'تم استلام طلبك. الدفع عند الاستلام.', orderId: order.id });
});
app.get('/admin', (_req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/api/admin/orders', (req, res) => {
  if (req.headers['x-admin-password'] !== ADMIN_PASSWORD) return res.status(401).json({ error: 'كلمة مرور الإدارة غير صحيحة.' });
  res.json(JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')));
});

app.put('/api/admin/orders/:id/status', (req, res) => {
  if (req.headers['x-admin-password'] !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const allowed = ['new', 'processing', 'shipped', 'completed', 'cancelled'];
  const { status } = req.body || {};

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const all = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  const order = all.find(o => String(o.id) === String(req.params.id));

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.status = status;
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(all, null, 2));

  res.json({ success: true, order });
});

app.get('/health', (_req, res) => res.json({ ok: true, store: 'ARZ' }));
app.listen(PORT, '0.0.0.0', () => console.log(`ARZ is running on port ${PORT}`));
