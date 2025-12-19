module.exports = {
  db: {
    host: '127.0.0.1',       // MySQL 地址
    user: 'root',            // MySQL 用户
    password: 'Password', // 请替换为你的真实密码
    database: 'telecom_shop',// 数据库名
    port: 3306
  },
  app: {
    port: 3000,              // 网站访问端口 http://localhost:3000
    baseUrl: 'http://localhost:3000'
  },
  contact: {
    email: 'xingzhiqiang1984@outlook.com'
  }
};