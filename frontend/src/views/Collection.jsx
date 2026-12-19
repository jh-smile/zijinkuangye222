import { useState } from 'react'
import { Button, Card, Col, DatePicker, Form, Input, Row, Select, Upload, message } from 'antd'
import {
  ArrowRightOutlined, CloudUploadOutlined, FileAddOutlined, FileTextOutlined,
  InfoCircleOutlined, QuestionCircleOutlined, SafetyCertificateOutlined
} from '@ant-design/icons'
import { submitCollection } from '../api'

const documentTypes = ['法律法规', '政策文件', '行业标准', '合规指南', '监管通知', '其他']
const countries = ['中国', '澳大利亚', '加拿大', '秘鲁', '刚果(金)', '哥伦比亚', '俄罗斯', '塞尔维亚', '其他']
const languages = ['中文', '英文', '西班牙语', '法语', '俄语', '其他']
const options = (items) => items.map((item) => ({ label: item, value: item }))
const MAX_FILE_SIZE = 10 * 1024 * 1024

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

export default function Collection() {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  const reset = () => {
    form.resetFields()
    setSelectedFile(null)
  }

  const onFinish = async (values) => {
    if (selectedFile && selectedFile.size > MAX_FILE_SIZE) {
      message.error('文件大小不能超过 10MB')
      return
    }
    setSubmitting(true)
    try {
      const fileData = selectedFile ? await readAsDataUrl(selectedFile) : ''
      await submitCollection({
        ...values,
        publishDate: values.publishDate.format('YYYY-MM-DD'),
        effectiveDate: values.effectiveDate ? values.effectiveDate.format('YYYY-MM-DD') : '',
        fileName: selectedFile?.name || '',
        fileData
      })
      message.success('文档提交成功！将在审核后发布。')
      reset()
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="collection inner-page">
      <section className="compact-hero">
        <div className="page-container">
          <div className="eyebrow"><span /> DOCUMENT INTAKE</div>
          <h1>让每一份合规文件<br /><em>准确进入全球知识网络</em></h1>
          <p>标准化录入、上传和管理跨境合规文档，让信息更易检索、更具价值。</p>
          <div className="process-steps"><span className="active"><b>01</b> 信息录入</span><i /><span><b>02</b> 专业审核</span><i /><span><b>03</b> 发布共享</span></div>
        </div>
      </section>

      <div className="page-container page-body">
        <Row gutter={[24, 24]} align="top">
          <Col xs={24} lg={17}>
            <Card className="form-card" title={<span className="card-title"><FileAddOutlined /> 文档信息录入 <small>DOCUMENT DETAILS</small></span>}>
              <Form form={form} layout="vertical" onFinish={onFinish} requiredMark="optional">
                <Form.Item label="文档标题" name="documentTitle" rules={[{ required: true, message: '请输入文档标题' }]}>
                  <Input placeholder="请输入完整、准确的文档标题" allowClear />
                </Form.Item>

                <Row gutter={20}>
                  <Col xs={24} sm={12}>
                    <Form.Item label="文档类型" name="documentType" rules={[{ required: true, message: '请选择文档类型' }]}>
                      <Select placeholder="请选择文档类型" options={options(documentTypes)} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item label="适用国家/地区" name="country" rules={[{ required: true, message: '请选择国家/地区' }]}>
                      <Select placeholder="请选择国家/地区" options={options(countries)} />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={20}>
                  <Col xs={24} sm={12}>
                    <Form.Item label="文档语言" name="language" rules={[{ required: true, message: '请选择语言' }]}>
                      <Select placeholder="请选择语言" options={options(languages)} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item label="文档来源" name="source">
                      <Input placeholder="如：政府官网、监管机构等" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={20}>
                  <Col xs={24} sm={12}>
                    <Form.Item label="发布日期" name="publishDate" rules={[{ required: true, message: '请选择发布日期' }]}>
                      <DatePicker placeholder="选择发布日期" className="full-width" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item label="生效日期" name="effectiveDate">
                      <DatePicker placeholder="选择生效日期" className="full-width" />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item label="关键词" name="keywords">
                  <Input placeholder="多个关键词用逗号分隔" />
                </Form.Item>
                <Form.Item label="文档摘要" name="description">
                  <Input.TextArea rows={4} placeholder="请简明概括文档的适用范围与主要内容" />
                </Form.Item>
                <Form.Item label="上传文档" className="upload-field">
                  <Upload.Dragger
                    accept=".pdf,.doc,.docx,.txt"
                    maxCount={1}
                    fileList={selectedFile ? [{ uid: selectedFile.uid || selectedFile.name, name: selectedFile.name }] : []}
                    beforeUpload={(file) => {
                      setSelectedFile(file)
                      return false
                    }}
                    onRemove={() => setSelectedFile(null)}
                  >
                    <div className="upload-icon"><CloudUploadOutlined /></div>
                    <div className="upload-title">将文件拖至此处，或<em>点击选择文件</em></div>
                    <div className="upload-tip">支持 PDF / DOC / DOCX / TXT，单个文件最大 10MB</div>
                  </Upload.Dragger>
                  {selectedFile && <div className="file-name"><FileTextOutlined /> 已选择：{selectedFile.name}</div>}
                </Form.Item>
                <div className="form-actions">
                  <span><SafetyCertificateOutlined /> 信息将被安全传输并进入审核流程</span>
                  <div><Button htmlType="button" onClick={reset}>重置</Button><Button type="primary" htmlType="submit" loading={submitting}>提交审核 <ArrowRightOutlined /></Button></div>
                </div>
              </Form>
            </Card>
          </Col>

          <Col xs={24} lg={7}>
            <Card className="info-card guide-card" title={<span><InfoCircleOutlined /> 采集说明</span>}>
              <ul className="info-list">
                <li><b>01</b><span>请确保上传的文档内容真实、准确</span></li>
                <li><b>02</b><span>标有 <span className="required-star">*</span> 的字段为必填项</span></li>
                <li><b>03</b><span>关键词有助于文档检索和分类</span></li>
                <li><b>04</b><span>文档摘要应简明概括主要内容</span></li>
                <li><b>05</b><span>上传的文档将经过审核后发布</span></li>
              </ul>
            </Card>
            <Card className="info-card stat-info-card" title="本月采集概览">
              <div className="mini-stats"><div className="mini-stat"><div className="num">1,245</div><div className="lbl">本月采集</div></div><div className="mini-stat"><div className="num">89<small>%</small></div><div className="lbl">审核通过率</div></div><div className="mini-stat"><div className="num">24<small>h</small></div><div className="lbl">平均处理</div></div></div>
            </Card>
            <Card className="info-card" title={<span><QuestionCircleOutlined /> 常见问题</span>}>
              <div className="faq"><strong>文档审核需要多长时间？</strong><p>一般在 24 小时内完成审核。</p></div>
              <div className="faq"><strong>支持哪些文档格式？</strong><p>支持 PDF、DOC、DOCX、TXT 格式。</p></div>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  )
}
