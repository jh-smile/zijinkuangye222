import { Router } from 'express'
import { existsSync, readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, extname, join } from 'path'
import { attachUser, requireAdmin } from './auth.js'
import { query } from '../db.js'

const router = Router()
const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = join(__dirname, '..', 'data')

// 静态站点配置仍读取仓库内 site.json（随代码部署，不入库）
const readSite = () => JSON.parse(readFileSync(join(dataDir, 'site.json'), 'utf-8'))

// async 路由包装：数据库异常统一交给全局错误处理
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// 关键词字符串转数组，兼容中英文逗号
const toKeywords = (value) =>
  Array.isArray(value)
    ? value
    : String(value || '')
        .split(/[,，、]/)
        .map((item) => item.trim())
        .filter(Boolean)

const parseKeywords = (value) => {
  if (!value) return []
  try {
    const arr = JSON.parse(value)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

const iso = (date) => (date ? new Date(date).toISOString() : '')

// 从 data URI 中提取纯 base64
const extractBase64 = (fileData) => {
  const matched = /^data:.*?;base64,(.+)$/.exec(String(fileData || ''))
  return matched ? matched[1] : ''
}

const contentTypeMap = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp'
}

const sendBase64 = (res, fileData, fileName) => {
  const ext = extname(String(fileName || '')).toLowerCase()
  res.setHeader('Content-Type', contentTypeMap[ext] || 'application/octet-stream')
  res.send(Buffer.from(fileData || '', 'base64'))
}

// ---------- 数据行映射 ----------
const mapSubmission = (row) => ({
  id: row.id,
  documentTitle: row.documentTitle,
  documentType: row.documentType,
  country: row.country,
  language: row.language,
  source: row.source,
  publishDate: row.publishDate,
  effectiveDate: row.effectiveDate,
  keywords: parseKeywords(row.keywords),
  description: row.description,
  fileName: row.fileName,
  hasFile: Boolean(row.fileData),
  status: row.status,
  reviewComment: row.reviewComment,
  submittedBy: row.submittedBy,
  submittedAt: iso(row.submittedAt),
  reviewedAt: iso(row.reviewedAt),
  publishedDocId: row.publishedDocId
})

const mapDocument = (row) => ({
  id: row.id,
  title: row.title,
  type: row.type,
  country: row.country,
  language: row.language,
  publishDate: row.publishDate,
  effectiveDate: row.effectiveDate,
  source: row.source,
  keywords: parseKeywords(row.keywords),
  summary: row.summary,
  fileName: row.fileName,
  hasFile: Boolean(row.fileData)
})

const mapMessage = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  company: row.company,
  subject: row.subject,
  message: row.message,
  status: row.status,
  submittedBy: row.submittedBy,
  createdAt: iso(row.createdAt)
})

// ---------- 首页数据：统计 / 核心功能 / 最新动态 ----------
router.get('/home', (req, res) => {
  const site = readSite()
  res.json({
    code: 0,
    data: { stats: site.stats, features: site.features, updates: site.updates }
  })
})

// 文档附件下载（公开）
router.get('/documents/:id/file', asyncHandler(async (req, res) => {
  const [rows] = await query('SELECT * FROM documents WHERE id = ?', [req.params.id])
  const document = rows[0]
  if (!document || !document.fileData) {
    return res.status(404).json({ code: 404, message: '该文档暂无附件' })
  }
  sendBase64(res, document.fileData, document.fileName)
}))

// 删除文档：仅管理员可操作
router.delete('/documents/:id', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await query('SELECT * FROM documents WHERE id = ?', [req.params.id])
  const document = rows[0]
  if (!document) {
    return res.status(404).json({ code: 404, message: '文档不存在或已被删除' })
  }
  await query('DELETE FROM documents WHERE id = ?', [req.params.id])
  res.json({ code: 0, message: '文档已删除', data: { id: document.id } })
}))

// 文档列表（支持关键词 / 类型 / 国家 / 语言 过滤）
router.get('/documents', asyncHandler(async (req, res) => {
  const { keyword, type, country, language } = req.query
  const where = []
  const params = []

  if (type) { where.push('type = ?'); params.push(type) }
  if (country) { where.push('country = ?'); params.push(country) }
  if (language) { where.push('language = ?'); params.push(language) }
  if (keyword) {
    where.push('(title LIKE ? OR keywords LIKE ? OR summary LIKE ?)')
    const k = `%${keyword}%`
    params.push(k, k, k)
  }

  const sql = `SELECT * FROM documents ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY publishDate DESC`
  const [rows] = await query(sql, params)
  const list = rows.map(mapDocument)
  res.json({ code: 0, data: list, total: list.length })
}))

// 关于我们数据
router.get('/about', (req, res) => {
  const site = readSite()
  res.json({
    code: 0,
    data: {
      companyInfo: site.companyInfo,
      milestones: site.milestones,
      globalPresence: site.globalPresence,
      values: site.values,
      team: site.team
    }
  })
})

// 联系我们数据
router.get('/contact', (req, res) => {
  const site = readSite()
  res.json({
    code: 0,
    data: { contactInfo: site.contactInfo, faqList: site.faqList }
  })
})

// 文本采集提交：写入待审核队列（登录后自动记录提交人）
router.post('/collection', attachUser, asyncHandler(async (req, res) => {
  const body = req.body || {}
  if (!body.documentTitle) {
    return res.status(400).json({ code: 400, message: '文档标题不能为空' })
  }

  const fileData = extractBase64(body.fileData)
  const keywords = JSON.stringify(toKeywords(body.keywords))

  const [result] = await query(
    `INSERT INTO submissions (
      documentTitle, documentType, country, language, source, publishDate, effectiveDate,
      keywords, description, fileName, fileData, status, reviewComment, submittedBy, reviewedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', ?, NULL)`,
    [
      body.documentTitle,
      body.documentType || '',
      body.country || '',
      body.language || '',
      body.source || '',
      body.publishDate || '',
      body.effectiveDate || '',
      keywords,
      body.description || '',
      body.fileName || '',
      fileData,
      req.user?.username || '游客'
    ]
  )

  const [rows] = await query('SELECT * FROM submissions WHERE id = ?', [result.insertId])
  const submission = mapSubmission(rows[0])

  res.json({
    code: 0,
    message: '文档提交成功，将在审核后发布',
    data: submission
  })
}))

// 审核列表：仅管理员可访问
router.get('/submissions', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.query
  let sql = 'SELECT * FROM submissions'
  const params = []
  if (status) { sql += ' WHERE status = ?'; params.push(status) }
  sql += ' ORDER BY submittedAt DESC'
  const [rows] = await query(sql, params)
  const list = rows.map(mapSubmission)
  res.json({ code: 0, data: list, total: list.length })
}))

// 审核附件下载：管理员通过 Authorization 请求头访问
router.get('/submissions/:id/file', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await query('SELECT * FROM submissions WHERE id = ?', [req.params.id])
  const submission = rows[0]
  if (!submission || !submission.fileData) {
    return res.status(404).json({ code: 404, message: '该提交没有附件' })
  }
  sendBase64(res, submission.fileData, submission.fileName)
}))

// 审核操作：仅管理员可操作，通过后写入文档库，驳回则记录原因
router.post('/submissions/:id/review', requireAdmin, asyncHandler(async (req, res) => {
  const { action, comment = '' } = req.body || {}
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ code: 400, message: '审核动作不合法' })
  }

  const [rows] = await query('SELECT * FROM submissions WHERE id = ?', [req.params.id])
  const submission = rows[0]
  if (!submission) {
    return res.status(404).json({ code: 404, message: '提交记录不存在' })
  }
  if (submission.status !== 'pending') {
    return res.status(400).json({ code: 400, message: '该文档已完成审核，请勿重复操作' })
  }

  let publishedDocId = submission.publishedDocId

  if (action === 'approve') {
    const [docResult] = await query(
      `INSERT INTO documents (title, type, country, language, publishDate, effectiveDate, source, keywords, summary, fileName, fileData)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        submission.documentTitle,
        submission.documentType,
        submission.country,
        submission.language,
        submission.publishDate,
        submission.effectiveDate,
        submission.source,
        submission.keywords,
        submission.description,
        submission.fileName,
        submission.fileData
      ]
    )
    publishedDocId = docResult.insertId
    await query(
      `UPDATE submissions SET status = 'approved', reviewComment = ?, reviewedAt = NOW(), publishedDocId = ? WHERE id = ?`,
      [comment, publishedDocId, submission.id]
    )
  } else {
    await query(
      `UPDATE submissions SET status = 'rejected', reviewComment = ?, reviewedAt = NOW() WHERE id = ?`,
      [comment, submission.id]
    )
  }

  const [updated] = await query('SELECT * FROM submissions WHERE id = ?', [submission.id])
  res.json({
    code: 0,
    message: action === 'approve' ? '审核通过，文档已发布' : '已驳回该文档',
    data: mapSubmission(updated[0])
  })
}))

// 联系留言提交：写入留言表，供管理员查看
router.post('/contact', attachUser, asyncHandler(async (req, res) => {
  const body = req.body || {}
  if (!body.name || !body.email || !body.subject || !body.message) {
    return res.status(400).json({ code: 400, message: '请填写必填项' })
  }

  const [result] = await query(
    `INSERT INTO contact_messages (name, email, phone, company, subject, message, status, submittedBy)
     VALUES (?, ?, ?, ?, ?, ?, 'unread', ?)`,
    [
      body.name,
      body.email,
      body.phone || '',
      body.company || '',
      body.subject,
      body.message,
      req.user?.username || body.name
    ]
  )

  res.json({ code: 0, message: '留言提交成功，我们会尽快与您联系', data: { id: result.insertId } })
}))

// 留言列表：仅管理员可查看，支持按状态筛选
router.get('/messages', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.query
  let sql = 'SELECT * FROM contact_messages'
  const params = []
  if (status) { sql += ' WHERE status = ?'; params.push(status) }
  sql += ' ORDER BY createdAt DESC'
  const [rows] = await query(sql, params)
  const list = rows.map(mapMessage)
  res.json({ code: 0, data: list, total: list.length })
}))

// 标记留言已读 / 恢复未读
router.post('/messages/:id/status', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.body || {}
  if (!['read', 'unread'].includes(status)) {
    return res.status(400).json({ code: 400, message: '状态不合法' })
  }
  const [rows] = await query('SELECT * FROM contact_messages WHERE id = ?', [req.params.id])
  const message = rows[0]
  if (!message) {
    return res.status(404).json({ code: 404, message: '留言不存在' })
  }
  await query('UPDATE contact_messages SET status = ? WHERE id = ?', [status, message.id])
  const [updated] = await query('SELECT * FROM contact_messages WHERE id = ?', [message.id])
  res.json({ code: 0, message: status === 'read' ? '已标记为已读' : '已恢复为未读', data: mapMessage(updated[0]) })
}))

export default router
