import { Router } from 'express'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import jwt from 'jsonwebtoken'

const router = Router()
const SECRET = process.env.JWT_SECRET || 'zijin-mining-secret-key'
const __dirname = dirname(fileURLToPath(import.meta.url))
const usersFile = join(__dirname, '..', 'data', 'users.json')

const readUsers = () => (existsSync(usersFile) ? JSON.parse(readFileSync(usersFile, 'utf-8')) : [])
const saveUsers = (users) => writeFileSync(usersFile, `${JSON.stringify(users, null, 2)}\n`, 'utf-8')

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

// 管理员校验：审核、留言管理等接口必须携带管理员 token（文件预览支持 query token）
export const requireAdmin = (req, res, next) => {
  const header = req.headers.authorization || ''
  const headerToken = header.startsWith('Bearer ') ? header.slice(7) : ''
  const token = headerToken || req.query.token || ''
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
export const loginHandler = (req, res) => {
  const { username, password, role } = req.body || {}
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码不能为空' })
  }

  const user = readUsers().find((item) => item.username === username && item.password === password)
  if (!user) {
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
}

// 游客注册：注册后自动登录
router.post('/register', (req, res) => {
  const { username, password, name } = req.body || {}
  const account = String(username || '').trim()
  const nickname = String(name || '').trim() || account

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(account)) {
    return res.status(400).json({ code: 400, message: '用户名需为 3-20 位字母、数字或下划线' })
  }
  if (String(password || '').length < 6) {
    return res.status(400).json({ code: 400, message: '密码至少 6 位' })
  }

  const users = readUsers()
  if (users.some((item) => item.username.toLowerCase() === account.toLowerCase())) {
    return res.status(400).json({ code: 400, message: '该用户名已被注册' })
  }

  const user = {
    username: account,
    password: String(password),
    name: nickname,
    role: 'guest',
    createdAt: new Date().toISOString()
  }
  users.push(user)
  saveUsers(users)

  res.json({
    code: 0,
    message: '注册成功',
    data: { token: signToken(user), user: publicUser(user) }
  })
})

// 当前登录用户
router.get('/me', attachUser, (req, res) => {
  if (!req.user) {
    return res.status(401).json({ code: 401, message: '未登录' })
  }
  const user = readUsers().find((item) => item.username === req.user.username)
  if (!user) {
    return res.status(401).json({ code: 401, message: '账号不存在' })
  }
  res.json({ code: 0, data: publicUser(user) })
})

router.post('/login', loginHandler)

export default router
