import { useEffect, useState } from 'react'
import { Spin } from 'antd'
import {
  BankOutlined, EnvironmentOutlined, GlobalOutlined, SafetyCertificateOutlined,
  ExperimentOutlined, RiseOutlined, TeamOutlined
} from '@ant-design/icons'
import { getAbout } from '../api'

const valueIcons = [SafetyCertificateOutlined, RiseOutlined, ExperimentOutlined, TeamOutlined]

export default function About() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ companyInfo: {}, values: [] })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getAbout()
        setData({
          companyInfo: res.data.companyInfo || {},
          values: res.data.values || []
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
      <div className="about-page">
        <section className="inner-hero about-heading">
          <div className="page-container">
            <div className="eyebrow"><span /> ABOUT ZIJIN MINING</div>
            <h1>立足资源，放眼世界<br /><em>以责任驱动长期价值</em></h1>
            <p>了解紫金矿业，以及我们服务全球合规经营的使命与实践。</p>
          </div>
        </section>

        <section className="about-company-section">
          <div className="page-container company-layout">
            <div className="company-statement">
              <span className="section-kicker">公司介绍 / COMPANY PROFILE</span>
              <h2>{data.companyInfo.name}</h2>
              <span className="company-english">{data.companyInfo.englishName}</span>
              <p className="company-description">{data.companyInfo.description}</p>
              <div className="company-details">
                <div className="company-detail">
                  <span className="detail-icon"><BankOutlined /></span>
                  <div><strong>成立时间</strong><p>{data.companyInfo.founded}</p></div>
                </div>
                <div className="company-detail">
                  <span className="detail-icon"><EnvironmentOutlined /></span>
                  <div><strong>总部位置</strong><p>{data.companyInfo.headquarters}</p></div>
                </div>
              </div>
            </div>
            <div className="company-numbers">
              <div className="company-number primary"><span>创立于</span><strong>1986<small>年</small></strong><p>深耕金属矿产资源开发</p></div>
              <div className="company-number"><GlobalOutlined /><strong>13<small>+</small></strong><p>海外国家重要矿业项目</p></div>
              <div className="company-number"><SafetyCertificateOutlined /><strong>284<small>位</small></strong><p>2023 福布斯全球上市公司 2000 强</p></div>
            </div>
          </div>
        </section>

        <section className="about-values-section">
          <div className="page-container">
            <div className="section-heading centered">
              <div className="eyebrow"><span /> OUR CORE VALUES</div>
              <h2>共同价值，指引每一步前行</h2>
              <p>将责任、创新与协作融入全球经营，创造可持续的长期价值。</p>
            </div>
            <div className="values-grid">
              {data.values.map((value, index) => {
                const Icon = valueIcons[index] || SafetyCertificateOutlined
                return (
                  <div key={value.title} className="value-card hover-card">
                    <span className="value-index">0{index + 1}</span>
                    <div className="value-icon"><Icon /></div>
                    <h3>{value.title}</h3>
                    <p>{value.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    </Spin>
  )
}
