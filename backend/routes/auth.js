import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'node:crypto'
import { query } from '../db.js'

const router = Router()
const SECRET = process.env.JWT_SECRET || randomBytes(48).toString('hex')
if (!process.env.JWT_SECRET) {
  console.warn('[auth] 未配置 JWT_SECRET，已生成本次运行专用密钥；服务重启后需重新登录')
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

const signToken = (user) => jwt.sign({ username: user.username, role: user.role }, SECRET, { expiresIn: '7d' })
const publicUser = (user) => ({ username: user.username, name: user.name, role: user.role })

// 解析可选登录态：未登录也不阻断请求
export const attachUser = (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (token) {
    try {
      req.user = jwt.verify(token, SECRET)
    } catch {
      req.user = null
    }
  }
  next()
}

// 管理员校验：审核、留言管理等接口必须通过 Authorization 请求头携带管理员 token
export const requireAdmin = (req, res, next) => {
  const header = req.headers.authorization || ''
  const headerToken = header.startsWith('Bearer ') ? header.slice(7) : ''
  const token = headerToken
  if (!token) {
    return res.status(401).json({ code: 401, message: '请先登录管理员账号' })
  }
  try {
    const payload = jwt.verify(token, SECRET)
    if (payload.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '仅管理员可执行该操作' })
    }
    req.user = payload
    next()
  } catch {
    return res.status(401).json({ code: 401, message: '登录状态已失效，请重新登录' })
  }
}

// 登录：按入口区分角色，管理员入口不允许游客账号登录
export const loginHandler = asyncHandler(async (req, res) => {
  const { username, password, role } = req.body || {}
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码不能为空' })
  }

  const [rows] = await query('SELECT * FROM users WHERE username = ?', [username])
  const user = rows[0]

  if (!user || user.password !== password) {
    return res.status(401).json({ code: 401, message: '用户名或密码错误' })
  }

  if (role === 'admin' && user.role !== 'admin') {
    return res.status(403).json({ code: 403, message: '该账号不是管理员账号，请从游客入口登录' })
  }
  if (role === 'guest' && user.role === 'admin') {
    return res.status(403).json({ code: 403, message: '管理员账号请从管理员入口登录' })
  }

  res.json({
    code: 0,
    message: '登录成功',
    data: { token: signToken(user), user: publicUser(user) }
  })
})

// 游客注册：注册后自动登录
router.post('/register', asyncHandler(async (req, res) => {
  const { username, password, name } = req.body || {}
  const account = String(username || '').trim()
  const nickname = String(name || '').trim() || account

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(account)) {
    return res.status(400).json({ code: 400, message: '用户名需为 3-20 位字母、数字或下划线' })
  }
  if (String(password || '').length < 6) {
    return res.status(400).json({ code: 400, message: '密码至少 6 位' })
  }

  const [exist] = await query('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', [account])
  if (exist[0]) {
    return res.status(400).json({ code: 400, message: '该用户名已被注册' })
  }

  await query(
    'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
    [account, String(password), nickname, 'guest']
  )

  const user = { username: account, password: String(password), name: nickname, role: 'guest' }
  res.json({
    code: 0,
    message: '注册成功',
    data: { token: signToken(user), user: publicUser(user) }
  })
}))

// 当前登录用户
router.get('/me', attachUser, asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ code: 401, message: '未登录' })
  }
  const [rows] = await query('SELECT * FROM users WHERE username = ?', [req.user.username])
  const user = rows[0]
  if (!user) {
    return res.status(401).json({ code: 401, message: '账号不存在' })
  }
  res.json({ code: 0, data: publicUser(user) })
}))

router.post('/login', loginHandler)

export default router
