import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Input, Modal, Pagination, Popconfirm, Select, Spin, message } from 'antd'
import {
  ArrowRightOutlined, DeleteOutlined, DownloadOutlined, FileTextOutlined, GlobalOutlined,
  ReadOutlined, SearchOutlined, TranslationOutlined
} from '@ant-design/icons'
import { deleteDocument, documentFileUrl, getDocuments } from '../api'
import { isAdmin } from '../auth'

const documentTypes = ['法律法规', '政策文件', '行业标准', '合规指南', '监管通知']
const countries = ['中国', '澳大利亚', '加拿大', '秘鲁', '刚果(金)', '哥伦比亚', '俄罗斯', '塞尔维亚', '欧洲', '南非']
const languages = ['中文', '英文', '西班牙语', '法语', '俄语']
const defaultFilters = { keyword: '', type: '', country: '', language: '', sortBy: 'date' }
const options = (items) => items.map((item) => ({ label: item, value: item }))
const pageSize = 6

export default function Documents() {
  const [loading, setLoading] = useState(true)
  const [allDocs, setAllDocs] = useState([])
  const [filters, setFilters] = useState(defaultFilters)
  const [currentPage, setCurrentPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const canManage = isAdmin()

  const removeDocument = async (doc) => {
    try {
      await deleteDocument(doc.id)
      message.success('文档已删除')
      setDetail(null)
      setReloadKey((key) => key + 1)
    } catch {
      // 错误提示由请求拦截器统一处理
    }
  }

  const downloadDocument = (doc) => {
    if (!doc.fileName) {
      message.info('该文档暂未提供附件')
      return
    }
    window.open(documentFileUrl(doc.id), '_blank')
  }

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await getDocuments({
          keyword: filters.keyword || undefined,
          type: filters.type || undefined,
          country: filters.country || undefined,
          language: filters.language || undefined
        })
        let list = res.data || []
        if (filters.sortBy === 'title') {
          list = [...list].sort((a, b) => a.title.localeCompare(b.title))
        }
        if (active) {
          setAllDocs(list)
          setCurrentPage(1)
        }
      } catch {
        // 错误提示由请求拦截器统一处理
      } finally {
        if (active) setLoading(false)
      }
    }, filters.keyword ? 400 : 0)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [filters, reloadKey])

  const pagedDocs = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return allDocs.slice(start, start + pageSize)
  }, [allDocs, currentPage])

  const updateFilter = (key, value) => {
    setFilters((previous) => ({ ...previous, [key]: value || '' }))
  }

  return (
    <div className="documents inner-page">
      <section className="compact-hero documents-hero">
        <div className="page-container">
          <div className="eyebrow"><span /> GLOBAL DOCUMENT LIBRARY</div>
          <h1>全球合规知识<br /><em>尽在一处</em></h1>
          <p>跨国家、跨语言检索权威法规与政策文件，快速定位您需要的关键信息。</p>
        </div>
      </section>

      <div className="page-container page-body">
        <Card className="filter-card">
          <div className="filter-heading"><span>检索文档</span><small>SEARCH & FILTER</small></div>
          <Input
            value={filters.keyword}
            placeholder="搜索文档标题、关键词或内容..."
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            className="search-input"
            onChange={(event) => updateFilter('keyword', event.target.value)}
          />
          <div className="filters">
            <Select value={filters.type || undefined} placeholder="全部类型" allowClear options={options(documentTypes)} onChange={(value) => updateFilter('type', value)} />
            <Select value={filters.country || undefined} placeholder="全部国家 / 地区" allowClear options={options(countries)} onChange={(value) => updateFilter('country', value)} />
            <Select value={filters.language || undefined} placeholder="全部语言" allowClear options={options(languages)} onChange={(value) => updateFilter('language', value)} />
            <Select
              value={filters.sortBy}
              className="sort-select"
              options={[{ label: '按发布日期', value: 'date' }, { label: '按文档标题', value: 'title' }]}
              onChange={(value) => updateFilter('sortBy', value)}
            />
            <Button onClick={() => setFilters({ ...defaultFilters })}>重置筛选</Button>
          </div>
        </Card>

        <div className="result-info"><div>文档检索结果 <span>DOCUMENT RESULTS</span></div><div>共 <strong>{allDocs.length}</strong> 篇文档 <i className="result-status" /> 持续更新</div></div>

        <Spin spinning={loading}>
          {pagedDocs.length ? (
            <div className="doc-list">
              {pagedDocs.map((doc, index) => (
                <Card key={doc.id} hoverable className="doc-card">
                  <div className="doc-card-index">{String((currentPage - 1) * pageSize + index + 1).padStart(2, '0')}</div>
                  <div className="doc-card-content">
                    <div className="doc-head">
                      <div className="doc-meta"><span><FileTextOutlined /> {doc.type}</span><span><GlobalOutlined /> {doc.country}</span><span><TranslationOutlined /> {doc.language}</span></div>
                      <h3 className="doc-title">{doc.title}</h3>
                    </div>
                    <p className="doc-summary">{doc.summary}</p>
                    <div className="doc-keywords">{doc.keywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}</div>
                    <div className="doc-foot">
                      <span className="doc-date">发布于 {doc.publishDate}{doc.effectiveDate && <><i /> 生效于 {doc.effectiveDate}</>}</span>
                      <div className="doc-actions">
                        <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadDocument(doc)}>下载文档</Button>
                        <Button size="small" type="primary" icon={<ReadOutlined />} onClick={() => setDetail(doc)}>查看详情</Button>
                        {canManage && (
                          <Popconfirm
                            title="删除该文档"
                            description="删除后将无法在文档中心查看，确定继续吗？"
                            okText="删除"
                            cancelText="取消"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => removeDocument(doc)}
                          >
                            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
                          </Popconfirm>
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRightOutlined className="doc-watermark-arrow" />
                </Card>
              ))}
            </div>
          ) : <div className="empty-panel"><Empty description="未找到匹配的文档" /></div>}
        </Spin>

        {allDocs.length > pageSize && <div className="pager"><Pagination current={currentPage} pageSize={pageSize} total={allDocs.length} onChange={setCurrentPage} /></div>}
      </div>

      <Modal
        open={!!detail}
        onCancel={() => setDetail(null)}
        title={detail?.title}
        width={640}
        footer={[
          canManage && detail && (
            <Popconfirm
              key="delete"
              title="删除该文档"
              description="删除后将无法在文档中心查看，确定继续吗？"
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
              onConfirm={() => removeDocument(detail)}
            >
              <Button danger icon={<DeleteOutlined />}>删除文档</Button>
            </Popconfirm>
          ),
          <Button key="download" icon={<DownloadOutlined />} onClick={() => downloadDocument(detail)}>下载文档</Button>,
          <Button key="close" type="primary" onClick={() => setDetail(null)}>关闭</Button>
        ]}
      >
        {detail && (
          <div className="doc-detail">
            <div className="doc-detail-meta">
              <span><FileTextOutlined /> {detail.type || '未分类'}</span>
              <span><GlobalOutlined /> {detail.country || '未标注'}</span>
              <span><TranslationOutlined /> {detail.language || '未标注'}</span>
            </div>
            <p className="doc-detail-summary">{detail.summary || '暂无摘要'}</p>
            {detail.keywords?.length > 0 && (
              <div className="doc-keywords">{detail.keywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}</div>
            )}
            <div className="doc-detail-rows">
              <div><span>发布日期</span><strong>{detail.publishDate || '—'}</strong></div>
              <div><span>生效日期</span><strong>{detail.effectiveDate || '—'}</strong></div>
              <div><span>文档来源</span><strong>{detail.source || '—'}</strong></div>
              <div><span>附件</span><strong>{detail.fileName || '暂未提供'}</strong></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
