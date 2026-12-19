import { Link } from 'react-router-dom'
import { EnvironmentOutlined, GlobalOutlined, MailOutlined, PhoneOutlined } from '@ant-design/icons'

const platformLinks = [
  { label: '首页概览', path: '/' },
  { label: '文本采集', path: '/collection' },
  { label: '文档中心', path: '/documents' },
  { label: '审核中心', path: '/review' },
  { label: '关于我们', path: '/about' },
  { label: '联系我们', path: '/contact' }
]
const resourceLinks = ['合规指南', '政策解读', '全球法规', '常见问题']

export default function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="footer-main">
        <div className="page-container footer-grid">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <span className="brand-mark" aria-hidden="true"><i /><b>Z</b></span>
              <span className="footer-logo-text">
                <strong>紫金矿业</strong>
                <small>ZIJIN MINING GROUP</small>
              </span>
            </Link>
            <p className="company-desc">以专业洞察连接全球法规，为跨境矿业经营提供清晰、及时、可信赖的合规信息支持。</p>
            <div className="footer-badge"><GlobalOutlined /> 服务全球矿业合规管理</div>
          </div>

          <div className="footer-column">
            <h4>平台导航</h4>
            <ul>{platformLinks.map((link) => <li key={link.path}><Link to={link.path}>{link.label}</Link></li>)}</ul>
          </div>
          <div className="footer-column">
            <h4>资源中心</h4>
            <ul>{resourceLinks.map((label) => <li key={label}><Link to="/documents">{label}</Link></li>)}</ul>
          </div>
          <div className="footer-column footer-contact">
            <h4>联系我们</h4>
            <ul className="contact-list">
              <li><EnvironmentOutlined /><span>福建省龙岩市上杭县<br />紫金大道1号</span></li>
              <li><PhoneOutlined /><span>+86 597-3833108</span></li>
              <li><MailOutlined /><span>compliance@zijinmining.com</span></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="page-container copyright">
          <p>&copy; {new Date().getFullYear()} 紫金矿业集团股份有限公司</p>
          <span>ZIJIN MINING · GLOBAL COMPLIANCE PLATFORM</span>
        </div>
      </div>
    </footer>
  )
}
