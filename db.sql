-- 创建数据库
-- 初始化数据库
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS telecom_shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE telecom_shop;

-- 产品表
DROP TABLE IF EXISTS products;
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  `condition` ENUM('new','refurbished') NOT NULL,
  warranty_months INT NOT NULL DEFAULT 12,
  image_url VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 产品多语言内容表
DROP TABLE IF EXISTS product_translations;
CREATE TABLE product_translations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  lang ENUM('en','fr','ar','zh') NOT NULL,
  name VARCHAR(255) NOT NULL,
  short_desc VARCHAR(500),
  long_desc TEXT,
  specs TEXT COMMENT '存 JSON 字符串(参数表)',           
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 订单表
DROP TABLE IF EXISTS orders;
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(32) NOT NULL UNIQUE,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  country VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  postal_code VARCHAR(20),
  payment_method VARCHAR(100),
  remarks TEXT,
  status ENUM('pending','waiting_payment','paid','shipped','delivered','cancelled')
         DEFAULT 'pending',
  courier_name VARCHAR(100),
  tracking_number VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 示例产品（1 个新机，1 个翻新）
INSERT INTO products (`condition`, warranty_months, image_url)
VALUES
    ('new', 12, 'images/phone_new.jpg'),
    ('refurbished', 6, 'images/phone_refurbished.jpg');



-- 示例产品多语言内容（仅举例，真实请自己改）
INSERT INTO product_translations (product_id, lang, name, short_desc, long_desc, specs)
VALUES
(1, 'en', 'Huawei MA5600T New', 'New OLT device', 'Brand new telecom OLT with 1-year warranty',
 '{"Brand":"Huawei","Model":"MA5600T","Type":"OLT","Ports":"16 x GPON","Power":"-48V DC"}'),
(1, 'fr', 'Huawei MA5600T Neuf', 'Nouvel OLT', 'Équipement OLT neuf avec garantie 1 an',
 '{"Marque":"Huawei","Modèle":"MA5600T","Type":"OLT","Ports":"16 x GPON","Alimentation":"-48V DC"}'),
(1, 'ar', 'Huawei MA5600T جديد', 'جهاز OLT جديد', 'جهاز اتصالات OLT جديد مع ضمان سنة واحدة',
 '{"العلامة التجارية":"Huawei","الطراز":"MA5600T","النوع":"OLT","المنافذ":"16 × GPON","الطاقة":"-48V DC"}'),
(1, 'zh', '华为 MA5600T 全新', '全新 OLT 设备', '全新光接入 OLT，提供一年保修。',
 '{"品牌":"华为","型号":"MA5600T","类型":"OLT","端口":"16 × GPON","供电":"-48V 直流"}'),

(2, 'en', 'Cisco Switch Refurbished', 'Refurbished switch', 'Refurbished telecom switch with 1-year warranty',
 '{"Brand":"Cisco","Type":"Switch","Ports":"24 x GE","Power":"AC 220V"}'),
(2, 'fr', 'Commutateur Cisco Reconditionné', 'Commutateur reconditionné', 'Commutateur télécom reconditionné avec garantie 1 an',
 '{"Marque":"Cisco","Type":"Switch","Ports":"24 x GE","Alimentation":"AC 220V"}'),
(2, 'ar', 'مفتاح Cisco مجدد', 'مفتاح شبكة مجدد', 'مفتاح اتصالات مجدد مع ضمان سنة واحدة',
 '{"العلامة التجارية":"Cisco","النوع":"Switch","المنافذ":"24 × GE","الطاقة":"AC 220V"}'),
(2, 'zh', '思科交换机 翻新', '翻新交换机', '翻新思科通信交换机，一年保修。',
 '{"品牌":"思科","类型":"交换机","端口":"24 × 千兆","供电":"AC 220V"}');
SET FOREIGN_KEY_CHECKS = 1;
