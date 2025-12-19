const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const expressLayouts = require('express-ejs-layouts');
const config = require('./config');
const mysql = require('mysql2/promise');

const app = express();

// 静态与解析中间件
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// 视图与布局
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// 创建数据库连接池
const pool = mysql.createPool(config.db);

// 支持语言
const SUPPORTED_LANGS = ['en', 'fr', 'ar', 'zh'];
const DEFAULT_LANG = 'en';

// 简单中间件：获取当前语言与多语言固定文本
app.use((req, res, next) => {
  let lang = req.query.lang;
  if (!SUPPORTED_LANGS.includes(lang)) {
    lang = DEFAULT_LANG;
  }
  res.locals.lang = lang;
  res.locals.contact = config.contact;
  res.locals.baseUrl = config.app.baseUrl;

  const texts = {
    en: {
      nav_products: 'Products',
      condition_new: 'New',
      condition_refurbished: 'Refurbished',
      view_details: 'View Details',
      nav_home: 'Home',
      submit_order: 'Submit Order',
      quantity: 'Quantity',
      warranty_months: 'Warranty (months)',
      back_to_list: 'Back to list',
      order_success: 'Order placed successfully!',
      order_failed: 'Order failed. Please try again.'
    },
    fr: {
      nav_products: 'Produits',
      condition_new: 'Neuf',
      condition_refurbished: 'Reconditionné',
      view_details: 'Voir les détails',
      nav_home: 'Accueil',
      submit_order: 'Passer la commande',
      quantity: 'Quantité',
      warranty_months: 'Garantie (mois)',
      back_to_list: 'Retour à la liste',
      order_success: 'Commande passée avec succès !',
      order_failed: 'Échec de la commande. Veuillez réessayer.'
    },
    ar: {
      nav_products: 'المنتجات',
      condition_new: 'جديد',
      condition_refurbished: 'مجدّد',
      view_details: 'عرض التفاصيل',
      nav_home: 'الرئيسية',
      submit_order: 'إرسال الطلب',
      quantity: 'الكمية',
      warranty_months: 'الضمان (شهور)',
      back_to_list: 'العودة للقائمة',
      order_success: 'تم تقديم الطلب بنجاح!',
      order_failed: 'فشل الطلب. حاول مرة أخرى.'
    },
    zh: {
      nav_products: '产品列表',
      condition_new: '新品',
      condition_refurbished: '翻新',
      view_details: '查看详情',
      nav_home: '主页',
      submit_order: '提交订单',
      quantity: '数量',
      warranty_months: '质保（月）',
      back_to_list: '返回列表',
      order_success: '下单成功！',
      order_failed: '下单失败，请重试。'
    }
  };
  res.locals.t = texts[lang];
  next();
});

// 工具函数：生成订单号
function generateOrderNo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const ts = `${y}${m}${d}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ORD-${ts}-${rand}`;
}

// 首页
app.get('/', async (req, res) => {
  try {
    const { lang } = res.locals;
    // 取最新的 6 个产品
    const [rows] = await pool.query(
      `SELECT p.id, p.condition, p.warranty_months, p.image_url,
              pt.name, pt.short_desc
       FROM products p
       LEFT JOIN product_translations pt
         ON pt.product_id = p.id AND pt.lang = ?
       ORDER BY p.created_at DESC
       LIMIT 6`, [lang]
    );
    res.render('home', { products: rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// 产品列表
app.get('/products', async (req, res) => {
  try {
    const { lang } = res.locals;
    const [rows] = await pool.query(
      `SELECT p.id, p.condition, p.warranty_months, p.image_url,
              pt.name, pt.short_desc
       FROM products p
       LEFT JOIN product_translations pt
         ON pt.product_id = p.id AND pt.lang = ?
       ORDER BY p.created_at DESC`, [lang]
    );
    res.render('products', { products: rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// 产品详情
app.get('/products/:id', async (req, res) => {
  try {
    const { lang } = res.locals;
    const productId = parseInt(req.params.id, 10);
    if (Number.isNaN(productId)) return res.status(400).send('Bad request');

    const [[product]] = await pool.query(
      `SELECT p.id, p.condition, p.warranty_months, p.image_url,
              pt.name, pt.short_desc, pt.long_desc, pt.specs
       FROM products p
       LEFT JOIN product_translations pt
         ON pt.product_id = p.id AND pt.lang = ?
       WHERE p.id = ?`, [lang, productId]
    );

    if (!product) return res.status(404).send('Product not found');

    // specs 是存 JSON 字符串
    let specs = {};
    try {
      specs = product.specs ? JSON.parse(product.specs) : {};
    } catch {
      specs = {};
    }

    res.render('product_detail', { product, specs });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// 下单提交
app.post('/orders', async (req, res) => {
  try {
    const {
      product_id,
      quantity,
      customer_name,
      email,
      phone,
      country,
      city,
      address,
      postal_code,
      payment_method,
      remarks
    } = req.body;

    // 基本校验
    const pid = parseInt(product_id, 10);
    const qty = parseInt(quantity, 10);
    if (!pid || !qty || qty <= 0 || !customer_name || !email || !phone || !country || !city || !address) {
      return res.status(400).json({ ok: false, msg: 'Invalid order data' });
    }

    const orderNo = generateOrderNo();

    await pool.query(
      `INSERT INTO orders
       (order_no, product_id, quantity, customer_name, email, phone, country, city, address, postal_code, payment_method, remarks, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [orderNo, pid, qty, customer_name, email, phone, country, city, address, postal_code || null, payment_method || null, remarks || null]
    );

    res.json({ ok: true, order_no: orderNo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, msg: 'Server error' });
  }
});

// 404 简单处理
app.use((req, res) => {
  res.status(404).send('Not Found');
});

// 启动
const port = config.app.port || 3000;
app.listen(port, () => {
  console.log(`Telecom Shop running at ${config.app.baseUrl}`);
});

