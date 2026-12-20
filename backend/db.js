import mysql from 'mysql2/promise'
import { readFile } from 'node:fs/promises'

// 数据库连接池：读取 Railway 注入的环境变量
const pool = mysql.createPool({
  host: process.env.MYSQLHOST,
  port: Number(process.env.MYSQLPORT || 3306),
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0
})

// 统一查询方法，返回 [rows, fields]
export const query = (sql, params = []) => pool.execute(sql, params)

// 新数据库首次启动时导入仓库自带的示例文档，已有文档时不重复写入
async function seedDocuments() {
  const [rows] = await query('SELECT COUNT(*) AS cnt FROM documents')
  if (Number(rows[0].cnt) > 0) return

  const documents = JSON.parse(await readFile(new URL('./data/documents.json', import.meta.url), 'utf-8'))
  for (const doc of documents) {
    await query(
      `INSERT INTO documents (title, type, country, language, publishDate, effectiveDate, source, keywords, summary, fileName)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        doc.title || '',
        doc.type || '',
        doc.country || '',
        doc.language || '',
        doc.publishDate || '',
        doc.effectiveDate || '',
        doc.source || '',
        JSON.stringify(Array.isArray(doc.keywords) ? doc.keywords : []),
        doc.summary || '',
        doc.fileName || ''
      ]
    )
  }
  console.log(`[db] 已导入 ${documents.length} 条初始文档`)
}

// 启动时自动建表 + 初始化默认管理员账号
export async function initDatabase() {
  // 用户表
  await query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role VARCHAR(20) NOT NULL DEFAULT 'guest',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`)

  // 提交审核队列表
  await query(`CREATE TABLE IF NOT EXISTS submissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    documentTitle VARCHAR(255),
    documentType VARCHAR(100),
    country VARCHAR(100),
    language VARCHAR(100),
    source VARCHAR(100),
    publishDate VARCHAR(50),
    effectiveDate VARCHAR(50),
    keywords TEXT,
    description TEXT,
    fileName VARCHAR(255),
    fileData LONGTEXT,
    status VARCHAR(20) DEFAULT 'pending',
    reviewComment TEXT,
    submittedBy VARCHAR(100),
    submittedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewedAt DATETIME NULL,
    publishedDocId INT NULL
  )`)

  // 已发布文档表
  await query(`CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    type VARCHAR(100),
    country VARCHAR(100),
    language VARCHAR(100),
    publishDate VARCHAR(50),
    effectiveDate VARCHAR(50),
    source VARCHAR(100),
    keywords TEXT,
    summary TEXT,
    fileName VARCHAR(255),
    fileData LONGTEXT
  )`)

  // 联系留言表
  await query(`CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(50),
    company VARCHAR(100),
    subject VARCHAR(255),
    message TEXT,
    status VARCHAR(20) DEFAULT 'unread',
    submittedBy VARCHAR(100),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`)

  // 没有管理员时，初始化默认管理员：admin / 123456
  const [rows] = await query('SELECT COUNT(*) AS cnt FROM users WHERE role = ?', ['admin'])
  if (rows[0].cnt === 0) {
    await query(
      'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
      ['admin', '123456', '平台管理员', 'admin']
    )
  }

  try {
    await seedDocuments()
  } catch (err) {
    console.error('[db] 初始文档导入失败：', err)
  }

  console.log('[db] 数据库初始化完成')
}

export default pool
