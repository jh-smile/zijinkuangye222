import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Form, Input, Segmented, message } from 'antd'
import {
  ArrowRightOutlined, GlobalOutlined, LockOutlined, SafetyCertificateOutlined,
  TeamOutlined, UserOutlined
} from '@ant-design/icons'
import { login, register } from '../api'
import { saveSession } from '../auth'

const entries = [
  { label: '游客入口', value: 'guest' },
  { label: '管理员入口', value: 'admin' }
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [entry, setEntry] = useState('guest')
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [loginForm] = Form.useForm()
  const [registerForm] = Form.useForm()

  const afterAuth = (user) => {
    const from = location.state?.from
    if (user.role === 'admin') {
      navigate(from && from !== '/login' ? from : '/review', { replace: true })
    } else {
      navigate(from && from !== '/login' ? from : '/', { replace: true })
    }
  }

  const onLogin = async (values) => {
    setLoading(true)
    try {
      const res = await login({ ...values, role: entry })
      saveSession(res.data)
      message.success(`欢迎，${res.data.user.name}`)
      afterAuth(res.data.user)
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setLoading(false)
    }
  }

  const onRegister = async (values) => {
    setLoading(true)
    try {
      const res = await register({ username: values.username, password: values.password, name: values.name })
      saveSession(res.data)
      message.success('注册成功，已自动登录')
      afterAuth(res.data.user)
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setLoading(false)
    }
  }

  const switchEntry = (value) => {
    setEntry(value)
    setMode('login')
    loginForm.resetFields()
    registerForm.resetFields()
  }

  return (
    <div className="login-page">
      <div className="login-grid-overlay" />
      <div className="login-box">
        <div className="login-brand-panel">
          <div className="login-brand"><span className="brand-mark"><i /><b>Z</b></span><span><strong>紫金矿业</strong><small>ZIJIN MINING GROUP</small></span></div>
          <div className="login-brand-copy">
            <div className="eyebrow"><span /> GLOBAL COMPLIANCE</div>
            <h1>连接全球信息<br />守护每一次决策</h1>
            <p>游客可提交合规文档与留言；管理员负责审核文档、查阅留言，共同维护平台内容质量。</p>
          </div>
          <div className="login-benefits">
            <span><GlobalOutlined /> 68 个国家与地区合规信息网络</span>
            <span><SafetyCertificateOutlined /> 专业、安全、可信赖的企业级服务</span>
          </div>
          <div className="login-brand-orbit"><GlobalOutlined /></div>
        </div>

        <div className="login-form-panel">
          <div className="login-header">
            <span className="login-welcome">WELCOME BACK</span>
            <h2>{entry === 'admin' ? '管理员登录' : mode === 'register' ? '游客注册' : '游客登录'}</h2>
            <p>{entry === 'admin' ? '仅限平台管理员访问审核与留言管理' : '登录后可提交文档、查看留言回复'}</p>
          </div>

          <Segmented block className="login-entry-switch" options={entries} value={entry} onChange={switchEntry} />

          {entry === 'guest' && (
            <Segmented
              block
              className="login-mode-switch"
              options={[{ label: '登录', value: 'login' }, { label: '注册', value: 'register' }]}
              value={mode}
              onChange={setMode}
            />
          )}

          {entry === 'admin' || mode === 'login' ? (
            <Form form={loginForm} layout="vertical" onFinish={onLogin} requiredMark={false} key={`${entry}-login`}>
              <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                <Input prefix={<UserOutlined />} placeholder="请输入用户名" allowClear autoComplete="username" size="large" />
              </Form.Item>
              <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" autoComplete="current-password" size="large" />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} className="login-btn" size="large">
                  {entry === 'admin' ? '进入管理后台' : '登录'} <ArrowRightOutlined />
                </Button>
              </Form.Item>
            </Form>
          ) : (
            <Form form={registerForm} layout="vertical" onFinish={onRegister} requiredMark={false}>
              <Form.Item label="用户名" name="username" rules={[
                { required: true, message: '请输入用户名' },
                { pattern: /^[a-zA-Z0-9_]{3,20}$/, message: '3-20 位字母、数字或下划线' }
              ]}>
                <Input prefix={<UserOutlined />} placeholder="设置登录用户名" allowClear autoComplete="username" size="large" />
              </Form.Item>
              <Form.Item label="昵称" name="name">
                <Input prefix={<TeamOutlined />} placeholder="选填，用于展示" allowClear size="large" />
              </Form.Item>
              <Form.Item label="密码" name="password" rules={[
                { required: true, message: '请输入密码' },
                { min: 6, message: '密码至少 6 位' }
              ]}>
                <Input.Password prefix={<LockOutlined />} placeholder="设置登录密码（至少 6 位）" autoComplete="new-password" size="large" />
              </Form.Item>
              <Form.Item
                label="确认密码"
                name="confirm"
                dependencies={['password']}
                rules={[
                  { required: true, message: '请再次输入密码' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) return Promise.resolve()
                      return Promise.reject(new Error('两次输入的密码不一致'))
                    }
                  })
                ]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="请再次输入密码" autoComplete="new-password" size="large" />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} className="login-btn" size="large">
                  注册并登录 <ArrowRightOutlined />
                </Button>
              </Form.Item>
            </Form>
          )}

          <div className="login-security"><LockOutlined /> 登录即表示您同意平台的安全与隐私政策</div>
        </div>
      </div>
    </div>
  )
}
