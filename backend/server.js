import express from 'express'
import cors from 'cors'
import healthRouter from './routes/health.js'
import authRouter, { loginHandler } from './routes/auth.js'
import contentRouter from './routes/content.js'
import { initDatabase } from './db.js'

const app = express()
const PORT = process.env.PORT || 3000
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

// 跨域：固定允许前端源并开启 credentials，避免 withCredentials 场景被浏览器拒绝
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
)
app.use(express.json({ limit: '20mb' }))

// 根路由
app.get('/', (req, res) => {
  res.json({
    name: 'zijinkuangye-backend',
    status: 'running',
    docs: {
      health: '/api/health',
      login: '/api/auth/login',
      content: '/api/content/*'
    }
  })
})

// 业务路由
app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.post('/api/login', loginHandler) // 兼容别名
app.use('/api/content', contentRouter)

// 404
app.use((req, res) => {
  res.status(404).json({ code: 404, message: 'Not Found', path: req.originalUrl })
})

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('[backend error]', err)
  res.status(500).json({ code: 500, message: err.message || 'Internal Server Error' })
})

// 先监听端口，保证 Railway 边缘代理能立刻探测到 Web 服务并挂载路由
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[backend] 服务已启动，端口：${PORT}`)
  console.log(`[backend] 允许跨域来源：${FRONTEND_ORIGIN}`)
})

// 端口开放后再异步初始化数据库（建表 + 默认管理员），不阻塞端口监听
initDatabase()
  .then(() => console.log('[db] 数据库初始化完成'))
  .catch((err) => console.error('[db] 数据库连接失败：', err))
