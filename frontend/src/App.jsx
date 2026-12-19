import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button, Result } from 'antd'
import AppHeader from './components/AppHeader'
import AppFooter from './components/AppFooter'
import Home from './views/Home'
import Collection from './views/Collection'
import Documents from './views/Documents'
import Review from './views/Review'
import Messages from './views/Messages'
import About from './views/About'
import Contact from './views/Contact'
import Login from './views/Login'
import { getCurrentUser } from './auth'

const titles = {
  '/': '首页',
  '/collection': '文本采集',
  '/documents': '文档展示',
  '/review': '审核中心',
  '/messages': '留言管理',
  '/about': '关于我们',
  '/contact': '联系我们',
  '/login': '登录'
}

// 管理端页面守卫：未登录跳转登录页，非管理员提示无权访问
function AdminRoute({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = getCurrentUser()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (user.role !== 'admin') {
    return (
      <Result
        status="403"
        title="无访问权限"
        subTitle="该页面仅对管理员开放，请使用管理员账号登录后访问。"
        extra={<Button type="primary" onClick={() => navigate('/login', { state: { from: location.pathname } })}>切换账号</Button>}
      />
    )
  }
  return children
}

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    const base = '紫金矿业跨境合规文本采集平台'
    document.title = titles[pathname] ? `${titles[pathname]} - ${base}` : base
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [pathname])

  return (
    <>
      <AppHeader />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/review" element={<AdminRoute><Review /></AdminRoute>} />
          <Route path="/messages" element={<AdminRoute><Messages /></AdminRoute>} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <AppFooter />
    </>
  )
}
