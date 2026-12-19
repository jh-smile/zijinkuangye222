import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Segmented, Spin, message } from 'antd'
import {
  AuditOutlined, CheckCircleOutlined, MailOutlined, PhoneOutlined,
  ReloadOutlined, TeamOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { getMessages, updateMessageStatus } from '../api'

const filterOptions = [
  { label: '全部', value: 'all' },
  { label: '未读', value: 'unread' },
  { label: '已读', value: 'read' }
]

const formatTime = (value) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '—')

export default function Messages() {
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('all')
  const [actingId, setActingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMessages()
      setMessages(res.data || [])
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
      unread: messages.filter((item) => item.status === 'unread').length,
      read: messages.filter((item) => item.status === 'read').length
    }),
    [messages]
  )

  const visibleList = useMemo(
    () => (status === 'all' ? messages : messages.filter((item) => item.status === status)),
    [messages, status]
  )

  const toggleStatus = async (item) => {
    const next = item.status === 'unread' ? 'read' : 'unread'
    setActingId(item.id)
    try {
      await updateMessageStatus(item.id, next)
      message.success(next === 'read' ? '已标记为已读' : '已恢复为未读')
      await load()
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="review-page inner-page">
      <section className="compact-hero review-hero">
        <div className="page-container">
          <div className="eyebrow"><span /> GUEST MESSAGES</div>
          <h1>倾听每一条留言<br /><em>及时回应关切</em></h1>
          <p>查看游客在联系页面提交的咨询与建议，标记处理状态，保持沟通顺畅。</p>
        </div>
      </section>

      <div className="page-container page-body">
        <div className="review-stats messages-stats">
          <div className="review-stat"><span><MailOutlined /> 未读留言</span><strong>{counts.unread}</strong></div>
          <div className="review-stat"><span><CheckCircleOutlined /> 已读留言</span><strong>{counts.read}</strong></div>
          <div className="review-stat total"><span><AuditOutlined /> 留言总数</span><strong>{messages.length}</strong></div>
        </div>

        <Card className="filter-card review-toolbar">
          <div className="filter-heading"><span>留言列表</span><small>MESSAGE INBOX</small></div>
          <div className="review-toolbar-row">
            <Segmented options={filterOptions} value={status} onChange={setStatus} />
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>刷新列表</Button>
          </div>
        </Card>

        <Spin spinning={loading}>
          {visibleList.length ? (
            <div className="submission-list">
              {visibleList.map((item) => (
                <Card key={item.id} className="submission-card">
                  <div className="submission-head">
                    <div className="submission-title">
                      <span className={`status-badge ${item.status === 'unread' ? 'pending' : 'approved'}`}>
                        <i />{item.status === 'unread' ? '未读' : '已读'}
                      </span>
                      <h3>{item.subject}</h3>
                    </div>
                    <span className="submission-id">NO.{String(item.id).padStart(3, '0')}</span>
                  </div>

                  <div className="doc-meta">
                    <span><TeamOutlined /> {item.name}</span>
                    <span><MailOutlined /> {item.email}</span>
                    {item.phone && <span><PhoneOutlined /> {item.phone}</span>}
                    <span className="submission-time">{item.company || '个人咨询'} · {formatTime(item.createdAt)}</span>
                  </div>

                  <p className="doc-summary message-body">{item.message}</p>

                  <div className="submission-foot">
                    <div className="submission-extra">
                      <span>提交人：{item.submittedBy || item.name}</span>
                    </div>
                    <Button size="small" onClick={() => toggleStatus(item)} loading={actingId === item.id}>
                      {item.status === 'unread' ? '标记已读' : '恢复未读'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="empty-panel">
              <Empty description={status === 'all' ? '暂无游客留言' : '当前状态下暂无留言'} />
            </div>
          )}
        </Spin>
      </div>
    </div>
  )
}
