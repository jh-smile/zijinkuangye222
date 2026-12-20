import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Input, Modal, Segmented, Spin, message } from 'antd'
import {
  CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, FileTextOutlined,
  GlobalOutlined, PaperClipOutlined, ReloadOutlined, SendOutlined, TranslationOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { getSubmissionFile, getSubmissions, reviewSubmission } from '../api'

const statusMeta = {
  pending: { label: '待审核', className: 'pending' },
  approved: { label: '已通过', className: 'approved' },
  rejected: { label: '已驳回', className: 'rejected' }
}

const filterOptions = [
  { label: '全部', value: 'all' },
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' }
]

const formatTime = (value) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '—')

export default function Review() {
  const [loading, setLoading] = useState(true)
  const [submissions, setSubmissions] = useState([])
  const [status, setStatus] = useState('all')
  const [rejecting, setRejecting] = useState(null)
  const [rejectComment, setRejectComment] = useState('')
  const [acting, setActing] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getSubmissions()
      setSubmissions(res.data || [])
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(
    () => ({
      pending: submissions.filter((item) => item.status === 'pending').length,
      approved: submissions.filter((item) => item.status === 'approved').length,
      rejected: submissions.filter((item) => item.status === 'rejected').length
    }),
    [submissions]
  )

  const visibleList = useMemo(
    () => (status === 'all' ? submissions : submissions.filter((item) => item.status === status)),
    [submissions, status]
  )

  const review = async (item, action, comment = '') => {
    setActing(true)
    try {
      await reviewSubmission(item.id, { action, comment })
      message.success(action === 'approve' ? '审核通过，文档已发布到文档中心' : '已驳回该文档')
      setRejecting(null)
      setRejectComment('')
      await load()
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setActing(false)
    }
  }

  const downloadAttachment = async (item) => {
    setDownloadingId(item.id)
    try {
      const blob = await getSubmissionFile(item.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = item.fileName || `附件-${item.id}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="review-page inner-page">
      <section className="compact-hero review-hero">
        <div className="page-container">
          <div className="eyebrow"><span /> REVIEW WORKSPACE</div>
          <h1>审核每一份提交<br /><em>让信息准确抵达</em></h1>
          <p>查看用户提交的合规文档，完成审核后自动发布到文档中心。</p>
          <div className="process-steps">
            <span><b>01</b> 信息录入</span><i /><span className="active"><b>02</b> 专业审核</span><i /><span><b>03</b> 发布共享</span>
          </div>
        </div>
      </section>

      <div className="page-container page-body">
        <div className="review-stats">
          <div className="review-stat"><span><ClockCircleOutlined /> 待审核</span><strong>{counts.pending}</strong></div>
          <div className="review-stat"><span><CheckCircleOutlined /> 已通过</span><strong>{counts.approved}</strong></div>
          <div className="review-stat"><span><CloseCircleOutlined /> 已驳回</span><strong>{counts.rejected}</strong></div>
          <div className="review-stat total"><span><FileTextOutlined /> 提交总数</span><strong>{submissions.length}</strong></div>
        </div>

        <Card className="filter-card review-toolbar">
          <div className="filter-heading"><span>提交记录</span><small>SUBMISSION QUEUE</small></div>
          <div className="review-toolbar-row">
            <Segmented options={filterOptions} value={status} onChange={setStatus} />
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>刷新列表</Button>
          </div>
        </Card>

        <Spin spinning={loading}>
          {visibleList.length ? (
            <div className="submission-list">
              {visibleList.map((item) => {
                const meta = statusMeta[item.status] || statusMeta.pending
                return (
                  <Card key={item.id} className="submission-card">
                    <div className="submission-head">
                      <div className="submission-title">
                        <span className={`status-badge ${meta.className}`}><i />{meta.label}</span>
                        <h3>{item.documentTitle}</h3>
                      </div>
                      <span className="submission-id">NO.{String(item.id).padStart(3, '0')}</span>
                    </div>

                    <div className="doc-meta">
                      {item.documentType && <span><FileTextOutlined /> {item.documentType}</span>}
                      {item.country && <span><GlobalOutlined /> {item.country}</span>}
                      {item.language && <span><TranslationOutlined /> {item.language}</span>}
                      <span className="submission-time">提交于 {formatTime(item.submittedAt)}</span>
                    </div>

                    {item.description && <p className="doc-summary">{item.description}</p>}

                    {item.keywords?.length > 0 && (
                      <div className="doc-keywords">{item.keywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}</div>
                    )}

                    <div className="submission-foot">
                      <div className="submission-extra">
                        <span>提交人：{item.submittedBy || '游客'}</span>
                        {item.source && <span>来源：{item.source}</span>}
                        {item.hasFile ? (
                          <button
                            type="button"
                            className="attachment-link"
                            onClick={() => downloadAttachment(item)}
                            disabled={downloadingId === item.id}
                          >
                            <PaperClipOutlined /> {downloadingId === item.id ? '正在下载…' : (item.fileName || '下载附件')}
                          </button>
                        ) : item.fileName && (
                          <span><PaperClipOutlined /> {item.fileName}（该记录未上传文件）</span>
                        )}
                        {item.publishDate && <span>发布日期：{item.publishDate}</span>}
                        {item.effectiveDate && <span>生效日期：{item.effectiveDate}</span>}
                      </div>
                      {item.status === 'pending' ? (
                        <div className="doc-actions">
                          <Button size="small" danger onClick={() => { setRejecting(item); setRejectComment('') }}>驳回</Button>
                          <Button size="small" type="primary" icon={<SendOutlined />} onClick={() => review(item, 'approve')} loading={acting}>通过并发布</Button>
                        </div>
                      ) : (
                        <div className="submission-result">
                          <span>{item.status === 'approved' ? '已发布至文档中心' : '驳回原因'}</span>
                          <strong>{item.reviewComment || (item.status === 'approved' ? `文档编号 ${item.publishedDocId}` : '未填写')}</strong>
                          <small>{formatTime(item.reviewedAt)}</small>
                        </div>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="empty-panel">
              <Empty description={status === 'all' ? '暂无提交记录，先去文本采集提交一份文档吧' : '当前状态下暂无记录'} />
            </div>
          )}
        </Spin>
      </div>

      <Modal
        title="驳回文档"
        open={!!rejecting}
        onCancel={() => setRejecting(null)}
        onOk={() => review(rejecting, 'reject', rejectComment)}
        okText="确认驳回"
        cancelText="取消"
        okButtonProps={{ danger: true, loading: acting }}
        destroyOnHidden
      >
        <p className="modal-tip">驳回后该文档不会发布，提交人可查看以下说明。</p>
        <Input.TextArea
          rows={4}
          value={rejectComment}
          onChange={(event) => setRejectComment(event.target.value)}
          placeholder="请说明驳回原因，例如：缺少生效日期或文档来源"
        />
      </Modal>
    </div>
  )
}
