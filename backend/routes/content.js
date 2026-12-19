import { Router } from 'express'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, extname, join } from 'path'
import { attachUser, requireAdmin } from './auth.js'

const router = Router()
const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = join(__dirname, '..', 'data')
const uploadDir = join(dataDir, 'uploads')

const readData = (file) => JSON.parse(readFileSync(join(dataDir, file), 'utf-8'))
const writeData = (file, data) => writeFileSync(join(dataDir, file), `${JSON.stringify(data, null, 2)}\n`, 'utf-8')

// 提交记录文件可能尚未创建，首次读取时返回空数组
const readSubmissions = () => (existsSync(join(dataDir, 'submissions.json')) ? readData('submissions.json') : [])
const saveSubmissions = (list) => writeData('submissions.json', list)

const readMessages = () => (existsSync(join(dataDir, 'contactMessages.json')) ? readData('contactMessages.json') : [])
const saveMessages = (list) => writeData('contactMessages.json', list)

// 可直接在浏览器预览的附件类型
const previewableExts = ['.pdf', '.txt', '.png', '.jpg', '.jpeg', '.webp']
const sendAttachment = (res, absolute, fileName) => {
  const ext = extname(absolute).toLowerCase()
  if (previewableExts.includes(ext)) {
    res.sendFile(absolute)
  } else {
    res.download(absolute, fileName || 'attachment')
  }
}

// 关键词字符串转数组，兼容中英文逗号
const toKeywords = (value) =>
  Array.isArray(value)
    ? value
    : String(value || '')
        .split(/[,，、]/)
        .map((item) => item.trim())
        .filter(Boolean)

// 保存前端以 base64 传来的附件，返回相对路径
const saveUpload = (fileData, fileName, id) => {
  const matched = /^data:.*?;base64,(.+)$/.exec(String(fileData || ''))
  if (!matched) return ''
  const ext = extname(String(fileName || '')).toLowerCase() || '.bin'
  const safeName = `submission-${id}${ext}`
  if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true })
  writeFileSync(join(uploadDir, safeName), Buffer.from(matched[1], 'base64'))
  return `uploads/${safeName}`
}

// 首页数据：统计 / 核心功能 / 最新动态
router.get('/home', (req, res) => {
  const site = readData('site.json')
  res.json({
    code: 0,
    data: {
      stats: site.stats,
      features: site.features,
      updates: site.updates
    }
  })
})

// 文档附件下载（公开）
router.get('/documents/:id/file', (req, res) => {
  const document = readData('documents.json').find((item) => String(item.id) === String(req.params.id))
  if (!document || !document.filePath) {
    return res.status(404).json({ code: 404, message: '该文档暂无附件' })
  }
  const absolute = join(dataDir, document.filePath)
  if (!existsSync(absolute)) {
    return res.status(404).json({ code: 404, message: '附件文件已丢失' })
  }
  sendAttachment(res, absolute, document.fileName)
})

// 删除文档：仅管理员可操作，同时清理附件文件
router.delete('/documents/:id', requireAdmin, (req, res) => {
  const documents = readData('documents.json')
  const index = documents.findIndex((item) => String(item.id) === String(req.params.id))
  if (index === -1) {
    return res.status(404).json({ code: 404, message: '文档不存在或已被删除' })
  }

  const [removed] = documents.splice(index, 1)
  writeData('documents.json', documents)

  if (removed.filePath) {
    const absolute = join(dataDir, removed.filePath)
    if (existsSync(absolute)) {
      try {
        unlinkSync(absolute)
      } catch {
        // 附件删除失败不影响文档删除结果
      }
    }
  }

  res.json({ code: 0, message: '文档已删除', data: { id: removed.id } })
})

// 文档列表（支持关键词 / 类型 / 国家 / 语言 过滤）
router.get('/documents', (req, res) => {
  const { keyword, type, country, language } = req.query
  let list = readData('documents.json')

  if (keyword) {
    const k = String(keyword).toLowerCase()
    list = list.filter(
      (d) =>
        d.title.toLowerCase().includes(k) ||
        d.keywords.some((x) => x.toLowerCase().includes(k)) ||
        d.summary.toLowerCase().includes(k)
    )
  }
  if (type) list = list.filter((d) => d.type === type)
  if (country) list = list.filter((d) => d.country === country)
  if (language) list = list.filter((d) => d.language === language)

  // 默认按发布日期倒序
  list = [...list].sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))

  res.json({ code: 0, data: list, total: list.length })
})

// 关于我们数据
router.get('/about', (req, res) => {
  const site = readData('site.json')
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
  const site = readData('site.json')
  res.json({
    code: 0,
    data: {
      contactInfo: site.contactInfo,
      faqList: site.faqList
    }
  })
})

// 文本采集提交：写入待审核队列（登录后自动记录提交人）
router.post('/collection', attachUser, (req, res) => {
  const body = req.body || {}
  if (!body.documentTitle) {
    return res.status(400).json({ code: 400, message: '文档标题不能为空' })
  }

  const submissions = readSubmissions()
  const nextId = submissions.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
  const filePath = saveUpload(body.fileData, body.fileName, nextId)
  const submission = {
    id: nextId,
    documentTitle: body.documentTitle,
    documentType: body.documentType || '',
    country: body.country || '',
    language: body.language || '',
    source: body.source || '',
    publishDate: body.publishDate || '',
    effectiveDate: body.effectiveDate || '',
    keywords: toKeywords(body.keywords),
    description: body.description || '',
    fileName: body.fileName || '',
    filePath,
    status: 'pending',
    reviewComment: '',
    submittedBy: req.user?.username || '游客',
    submittedAt: new Date().toISOString(),
    reviewedAt: ''
  }

  submissions.unshift(submission)
  saveSubmissions(submissions)

  res.json({
    code: 0,
    message: '文档提交成功，将在审核后发布',
    data: submission
  })
})

// 审核列表：仅管理员可访问
router.get('/submissions', requireAdmin, (req, res) => {
  const { status } = req.query
  let list = readSubmissions()
  if (status) list = list.filter((item) => item.status === status)
  res.json({ code: 0, data: list, total: list.length })
})

// 审核附件下载：管理员可通过 header token 或 query token 访问
router.get('/submissions/:id/file', requireAdmin, (req, res) => {
  const submission = readSubmissions().find((item) => String(item.id) === String(req.params.id))
  if (!submission || !submission.filePath) {
    return res.status(404).json({ code: 404, message: '该提交没有附件' })
  }
  const absolute = join(dataDir, submission.filePath)
  if (!existsSync(absolute)) {
    return res.status(404).json({ code: 404, message: '附件文件已丢失' })
  }
  sendAttachment(res, absolute, submission.fileName)
})

// 审核操作：仅管理员可操作，通过后写入文档库，驳回则记录原因
router.post('/submissions/:id/review', requireAdmin, (req, res) => {
  const { action, comment = '' } = req.body || {}
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ code: 400, message: '审核动作不合法' })
  }

  const submissions = readSubmissions()
  const submission = submissions.find((item) => String(item.id) === String(req.params.id))
  if (!submission) {
    return res.status(404).json({ code: 404, message: '提交记录不存在' })
  }
  if (submission.status !== 'pending') {
    return res.status(400).json({ code: 400, message: '该文档已完成审核，请勿重复操作' })
  }

  submission.reviewComment = comment
  submission.reviewedAt = new Date().toISOString()

  if (action === 'approve') {
    const documents = readData('documents.json')
    const nextDocId = documents.reduce((max, doc) => Math.max(max, Number(doc.id) || 0), 0) + 1
    const document = {
      id: nextDocId,
      title: submission.documentTitle,
      type: submission.documentType,
      country: submission.country,
      language: submission.language,
      publishDate: submission.publishDate,
      effectiveDate: submission.effectiveDate,
      source: submission.source,
      keywords: submission.keywords,
      summary: submission.description,
      fileName: submission.fileName || '',
      filePath: submission.filePath || ''
    }
    documents.unshift(document)
    writeData('documents.json', documents)

    submission.status = 'approved'
    submission.publishedDocId = nextDocId
  } else {
    submission.status = 'rejected'
  }

  saveSubmissions(submissions)
  res.json({
    code: 0,
    message: action === 'approve' ? '审核通过，文档已发布' : '已驳回该文档',
    data: submission
  })
})

// 联系留言提交：写入留言表，供管理员查看
router.post('/contact', attachUser, (req, res) => {
  const body = req.body || {}
  if (!body.name || !body.email || !body.subject || !body.message) {
    return res.status(400).json({ code: 400, message: '请填写必填项' })
  }

  const messages = readMessages()
  const nextId = messages.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
  const message = {
    id: nextId,
    name: body.name,
    email: body.email,
    phone: body.phone || '',
    company: body.company || '',
    subject: body.subject,
    message: body.message,
    status: 'unread',
    submittedBy: req.user?.username || body.name,
    createdAt: new Date().toISOString()
  }
  messages.unshift(message)
  saveMessages(messages)

  res.json({
    code: 0,
    message: '留言提交成功，我们会尽快与您联系',
    data: { id: message.id }
  })
})

// 留言列表：仅管理员可查看，支持按状态筛选
router.get('/messages', requireAdmin, (req, res) => {
  const { status } = req.query
  let list = readMessages()
  if (status) list = list.filter((item) => item.status === status)
  res.json({ code: 0, data: list, total: list.length })
})

// 标记留言已读 / 恢复未读
router.post('/messages/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body || {}
  if (!['read', 'unread'].includes(status)) {
    return res.status(400).json({ code: 400, message: '状态不合法' })
  }
  const messages = readMessages()
  const message = messages.find((item) => String(item.id) === String(req.params.id))
  if (!message) {
    return res.status(404).json({ code: 404, message: '留言不存在' })
  }
  message.status = status
  saveMessages(messages)
  res.json({ code: 0, message: status === 'read' ? '已标记为已读' : '已恢复为未读', data: message })
})

export default router
