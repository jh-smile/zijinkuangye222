import { useEffect, useState } from 'react'
import { Button, Card, Col, Form, Input, Row, Spin, message } from 'antd'
import {
  ArrowRightOutlined, CheckCircleFilled, ClockCircleOutlined, EnvironmentOutlined,
  GlobalOutlined, MailOutlined, PhoneOutlined, SendOutlined
} from '@ant-design/icons'
import { getContact, submitContact } from '../api'

const contactIcons = [EnvironmentOutlined, PhoneOutlined, MailOutlined, GlobalOutlined]
const hours = [
  { title: '客服热线', time: '周一至周五 9:00 - 18:00', note: '法定节假日除外' },
  { title: '在线咨询', time: '周一至周五 9:00 - 18:00', note: '工作时间内即时响应' },
  { title: '邮件回复', time: '24 小时内回复', note: '工作日优先处理' }
]

export default function Contact() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [data, setData] = useState({ contactInfo: [], faqList: [] })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getContact()
        setData({ contactInfo: res.data.contactInfo || [], faqList: res.data.faqList || [] })
      } catch {
        // 错误提示由请求拦截器统一处理
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const onFinish = async (values) => {
    setSubmitting(true)
    try {
      await submitContact(values)
      message.success('留言提交成功！我们会尽快与您联系。')
      form.resetFields()
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Spin spinning={loading}>
      <div className="contact-page">
        <section className="inner-hero contact-hero">
          <div className="page-container contact-hero-layout">
            <div><div className="eyebrow"><span /> CONNECT WITH US</div><h1>让沟通更简单<br /><em>让专业触手可及</em></h1><p>无论是合规咨询、平台使用还是合作建议，我们的专业团队随时准备为您提供支持。</p></div>
            <div className="contact-availability"><span className="availability-icon"><ClockCircleOutlined /></span><div><small>服务时间 / SERVICE HOURS</small><strong>09:00 — 18:00</strong><p><i /> 工作日专业团队在线</p></div></div>
          </div>
        </section>

        <section className="contact-info-section">
          <div className="page-container">
            <Row gutter={[18, 18]}>
              {data.contactInfo.map((info, index) => {
                const Icon = contactIcons[index] || GlobalOutlined
                return (
                  <Col key={info.title} xs={24} sm={12} lg={6}>
                    <div className="contact-info-card hover-card"><div className="contact-info-icon"><Icon /></div><span className="contact-index">0{index + 1}</span><h3>{info.title}</h3><p className="content">{info.content}</p><p className="detail">{info.detail}</p></div>
                  </Col>
                )
              })}
            </Row>
          </div>
        </section>

        <section className="contact-main-section">
          <div className="page-container">
            <Row gutter={[32, 40]}>
              <Col xs={24} lg={14}>
                <div className="section-heading"><div className="eyebrow"><span /> SEND A MESSAGE</div><h2 className="block-title">告诉我们，您的需求</h2><p className="block-desc">填写以下信息，我们将尽快与您取得联系。</p></div>
                <Card className="form-card contact-form-card">
                  <Form form={form} layout="vertical" onFinish={onFinish}>
                    <Row gutter={18}>
                      <Col xs={24} sm={12}><Form.Item label="姓名" name="name" rules={[{ required: true, message: '请输入姓名' }]}><Input placeholder="您的姓名" /></Form.Item></Col>
                      <Col xs={24} sm={12}><Form.Item label="邮箱" name="email" rules={[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '邮箱格式不正确' }]}><Input placeholder="name@company.com" /></Form.Item></Col>
                    </Row>
                    <Row gutter={18}>
                      <Col xs={24} sm={12}><Form.Item label="电话" name="phone"><Input placeholder="您的联系电话" /></Form.Item></Col>
                      <Col xs={24} sm={12}><Form.Item label="公司" name="company"><Input placeholder="您的公司名称" /></Form.Item></Col>
                    </Row>
                    <Form.Item label="主题" name="subject" rules={[{ required: true, message: '请输入主题' }]}><Input placeholder="请简要说明咨询事项" /></Form.Item>
                    <Form.Item label="留言内容" name="message" rules={[{ required: true, message: '请输入留言内容' }]}><Input.TextArea rows={5} placeholder="请详细描述您的问题或需求，以便我们更好地为您提供帮助" /></Form.Item>
                    <div className="form-actions"><span><CheckCircleFilled /> 我们重视并保护您的信息安全</span><div><Button htmlType="button" onClick={() => form.resetFields()}>重置</Button><Button type="primary" htmlType="submit" loading={submitting} icon={<SendOutlined />}>提交留言</Button></div></div>
                  </Form>
                </Card>
              </Col>

              <Col xs={24} lg={10}>
                <div className="section-heading"><div className="eyebrow"><span /> HEADQUARTERS</div><h2 className="block-title">莅临紫金矿业</h2></div>
                <div className="location-panel">
                  <div className="location-watermark"><EnvironmentOutlined /></div>
                  <span>中国 · 福建</span><h3>紫金矿业集团总部</h3>
                  <div className="location-intro"><p>福建省龙岩市上杭县紫金大道 1 号</p><p>如需到访或现场咨询，请提前通过电话或电子邮件与我们联系，我们将为您提供详细指引。</p></div>
                </div>
                <Card className="traffic-card"><h3>交通指引 <small>TRANSPORTATION</small></h3><ul><li><strong>飞机</strong><span>抵达厦门高崎国际机场，转乘大巴约 3 小时</span></li><li><strong>高铁</strong><span>抵达龙岩站，转乘出租车约 1 小时</span></li><li><strong>自驾</strong><span>导航至“紫金矿业集团股份有限公司”</span></li></ul></Card>
              </Col>
            </Row>
          </div>
        </section>

        <section className="faq-section">
          <div className="page-container">
            <div className="section-heading centered"><div className="eyebrow"><span /> FREQUENTLY ASKED</div><h2>常见问题</h2><p>快速了解平台使用与合规服务的相关解答。</p></div>
            <Row gutter={[20, 0]}>{data.faqList.map((faq, index) => <Col key={faq.question} xs={24} md={12}><div className="faq-item"><span className="faq-number">0{index + 1}</span><h3>{faq.question}</h3><p>{faq.answer}</p></div></Col>)}</Row>
          </div>
        </section>

        <section className="hours-section"><div className="page-container hours-panel"><div className="hours-title"><ClockCircleOutlined /><div><h2>时刻准备，为您提供支持</h2><p>选择适合您的方式，与紫金合规团队建立联系。</p></div></div><div className="hours-list">{hours.map((hour) => <div className="hours-item" key={hour.title}><span>{hour.title}</span><strong>{hour.time}</strong><small>{hour.note}</small></div>)}</div><Button type="primary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>回到顶部 <ArrowRightOutlined /></Button></div></section>
      </div>
    </Spin>
  )
}
