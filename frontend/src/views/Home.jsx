import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Col, Row, Spin } from 'antd'
import {
  ArrowRightOutlined, CheckCircleFilled, FileProtectOutlined, GlobalOutlined,
  LineChartOutlined, NodeIndexOutlined, SafetyCertificateOutlined, SearchOutlined,
  SyncOutlined, ThunderboltOutlined, TranslationOutlined
} from '@ant-design/icons'
import { getHome } from '../api'

const statIcons = [FileProtectOutlined, GlobalOutlined, ThunderboltOutlined, SafetyCertificateOutlined]
const featureIcons = [NodeIndexOutlined, TranslationOutlined, SyncOutlined, LineChartOutlined]

export default function Home() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ stats: [], features: [], updates: [] })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getHome()
        setData({
          stats: res.data.stats || [],
          features: res.data.features || [],
          updates: res.data.updates || []
        })
      } catch {
        // 错误提示由请求拦截器统一处理
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <Spin spinning={loading}>
      <div className="home">
        <section className="home-hero">
          <div className="hero-grid-overlay" />
          <div className="page-container hero-layout">
            <div className="hero-content">
              <div className="eyebrow"><span /> GLOBAL COMPLIANCE INTELLIGENCE</div>
              <h1>让全球合规<br /><em>清晰可见</em></h1>
              <p className="subtitle">汇聚全球矿业法规与政策动态，以智能技术连接信息、洞察与行动，为每一次跨境经营决策提供可靠依据。</p>
              <div className="hero-btns">
                <Button type="primary" size="large" onClick={() => navigate('/collection')}>开始文本采集 <ArrowRightOutlined /></Button>
                <Button size="large" onClick={() => navigate('/documents')}><SearchOutlined /> 探索文档中心</Button>
              </div>
              <div className="hero-assurance">
                <span><CheckCircleFilled /> 全球法规持续追踪</span>
                <span><CheckCircleFilled /> 多语言智能识别</span>
              </div>
            </div>

            <div className="hero-visual" aria-label="全球合规信息态势示意图">
              <div className="visual-topline"><span>COMPLIANCE NETWORK</span><span className="live-label"><i /> LIVE</span></div>
              <div className="globe-stage">
                <div className="orbit orbit-one"><i /></div>
                <div className="orbit orbit-two"><i /></div>
                <div className="globe-sphere">
                  <div className="globe-longitudes" />
                  <GlobalOutlined />
                </div>
                <span className="network-node node-one" />
                <span className="network-node node-two" />
                <span className="network-node node-three" />
                <span className="network-node node-four" />
              </div>
              <div className="visual-readout">
                <div><span>覆盖区域</span><strong>68<small>个国家 / 地区</small></strong></div>
                <div><span>信息网络</span><strong>24<small>小时持续监测</small></strong></div>
              </div>
              <div className="visual-caption"><span>GLOBAL REACH. LOCAL INSIGHT.</span><i /></div>
            </div>
          </div>
        </section>

        <section className="stats">
          <div className="page-container stats-grid">
            {data.stats.map((item, index) => {
              const Icon = statIcons[index] || FileProtectOutlined
              return (
                <div key={item.label} className="stat-card">
                  <div className="stat-icon"><Icon /></div>
                  <div><div className="stat-value">{item.value}</div><div className="stat-label">{item.label}</div></div>
                  <span className="stat-index">0{index + 1}</span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="features">
          <div className="page-container">
            <div className="section-heading centered">
              <div className="eyebrow"><span /> INTELLIGENT CAPABILITIES</div>
              <h2>让复杂信息，成为清晰洞察</h2>
              <p>从法规采集到风险分析，以一体化能力贯穿跨境合规工作流。</p>
            </div>
            <Row gutter={[20, 20]}>
              {data.features.map((feature, index) => {
                const Icon = featureIcons[index] || NodeIndexOutlined
                return (
                  <Col key={feature.title} xs={24} sm={12} lg={6}>
                    <div className="feature-card hover-card">
                      <div className="feature-card-top"><div className="feature-icon"><Icon /></div><span>0{index + 1}</span></div>
                      <h3>{feature.title}</h3>
                      <p>{feature.description}</p>
                      <div className="feature-line" />
                    </div>
                  </Col>
                )
              })}
            </Row>
          </div>
        </section>

        <section className="updates">
          <div className="page-container updates-layout">
            <div className="updates-intro">
              <div className="eyebrow"><span /> LATEST INTELLIGENCE</div>
              <h2>把握全球政策<br />每一次变化</h2>
              <p>聚焦重点矿业国家和地区，及时获取法规、政策与监管动态。</p>
              <Button type="link" onClick={() => navigate('/documents')}>进入文档中心 <ArrowRightOutlined /></Button>
            </div>
            <div className="update-list">
              {data.updates.slice(0, 3).map((update, index) => (
                <button key={update.title} className="update-item" onClick={() => navigate('/documents')}>
                  <span className="update-number">0{index + 1}</span>
                  <div className="update-date"><strong>{update.date.slice(8)}</strong><span>{update.date.slice(0, 7).replace('-', '.')}</span></div>
                  <div className="update-body"><span className="update-category">{update.category}</span><h4>{update.title}</h4></div>
                  <ArrowRightOutlined className="update-arrow" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="page-container">
            <div className="cta">
              <div className="cta-orbit" />
              <div><div className="eyebrow"><span /> START YOUR JOURNEY</div><h2>以合规洞察，护航全球业务</h2><p>从现在开始，构建更高效、更可靠的跨境合规信息管理体系。</p></div>
              <Button type="primary" size="large" onClick={() => navigate('/collection')}>立即开始使用 <ArrowRightOutlined /></Button>
            </div>
          </div>
        </section>
      </div>
    </Spin>
  )
}
