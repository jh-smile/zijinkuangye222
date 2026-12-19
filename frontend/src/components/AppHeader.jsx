import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Drawer, Dropdown, Menu } from 'antd'
import {
  ArrowRightOutlined, AuditOutlined, LogoutOutlined, MenuOutlined,
  MessageOutlined, UserOutlined
} from '@ant-design/icons'
import { clearSession, getCurrentUser } from '../auth'

const baseItems = [
  { key: '/', label: '首页' },
  { key: '/collection', label: '文本采集' },
  { key: '/documents', label: '文档中心' },
  { key: '/about', label: '关于我们' },
  { key: '/contact', label: '联系我们' }
]

const adminItems = [
  { key: '/review', label: '审核中心' },
  { key: '/messages', label: '留言管理' }
]

function Brand() {
  return (
    <span className="brand-lockup">
      <span className="brand-mark" aria-hidden="true"><i /><b>Z</b></span>
      <span className="logo-text">
        <strong>紫金矿业</strong>
        <small>GLOBAL COMPLIANCE</small>
      </span>
    </span>
  )
}

export default function AppHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState(getCurrentUser)

  useEffect(() => setMenuOpen(false), [location.pathname])

  useEffect(() => {
    const sync = () => setUser(getCurrentUser())
    window.addEventListener('zj-auth-change', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('zj-auth-change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const isAdmin = user?.role === 'admin'
  const menuItems = isAdmin ? [...baseItems.slice(0, 3), ...adminItems, ...baseItems.slice(3)] : baseItems

  const logout = () => {
    clearSession()
    navigate('/')
  }

  const userMenu = {
    items: [
      ...(isAdmin
        ? [
            { key: '/review', label: '审核中心', icon: <AuditOutlined /> },
            { key: '/messages', label: '留言管理', icon: <MessageOutlined /> }
          ]
        : [{ key: '/collection', label: '提交文档', icon: <ArrowRightOutlined /> }]),
      { type: 'divider' },
      { key: 'logout', label: '退出登录', icon: <LogoutOutlined />, danger: true }
    ],
    onClick: ({ key }) => (key === 'logout' ? logout() : navigate(key))
  }

  return (
    <header className="app-header">
      <div className="header-inner">
        <Link to="/" className="logo" aria-label="紫金矿业合规平台首页"><Brand /></Link>

        <Menu
          mode="horizontal"
          disabledOverflow
          items={menuItems}
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
          className="nav-menu"
        />

        <div className="header-actions">
          <span className="system-status"><i /> 全球合规网络</span>
          {user ? (
            <Dropdown menu={userMenu} placement="bottomRight" trigger={['click']}>
              <button className={`user-entry ${isAdmin ? 'admin' : ''}`} type="button">
                <span className="user-avatar">{user.name?.slice(0, 1) || 'Z'}</span>
                <span className="user-meta">
                  <strong>{user.name}</strong>
                  <small>{isAdmin ? '管理员' : '游客'}</small>
                </span>
              </button>
            </Dropdown>
          ) : (
            <Button className="login-entry" icon={<UserOutlined />} onClick={() => navigate('/login')}>登录 / 注册</Button>
          )}
          <Button className="mobile-menu-btn" type="text" icon={<MenuOutlined />} onClick={() => setMenuOpen(true)} aria-label="打开导航" />
        </div>
      </div>

      <Drawer
        className="mobile-nav-drawer"
        placement="right"
        width={310}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={<Brand />}
      >
        {user && (
          <div className="mobile-user-card">
            <span className="user-avatar">{user.name?.slice(0, 1) || 'Z'}</span>
            <div><strong>{user.name}</strong><small>{isAdmin ? '管理员账号' : '游客账号'}</small></div>
          </div>
        )}
        <Menu
          mode="inline"
          items={menuItems}
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
        />
        {user ? (
          <Button block danger icon={<LogoutOutlined />} onClick={logout}>退出登录</Button>
        ) : (
          <Button type="primary" block icon={<ArrowRightOutlined />} onClick={() => navigate('/login')}>登录 / 注册</Button>
        )}
        <div className="mobile-nav-foot">ZIJIN MINING · COMPLIANCE INTELLIGENCE</div>
      </Drawer>
    </header>
  )
}
