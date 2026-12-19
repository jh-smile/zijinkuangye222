import axios from 'axios'
import { message } from 'antd'

// axios 实例：线上直连后端公网地址
const request = axios.create({
  baseURL: 'https://zijinkuanye222-production-c7ff4774.up.railway.app/api',
  timeout: 15000,
  withCredentials: true
})

// 请求拦截：带上登录 token
request.interceptors.request.use((config) => {
  const token = localStorage.getItem('zj_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截：统一解包 { code, data, message }
request.interceptors.response.use(
  (response) => {
    const res = response.data
    // 文件流等非标准结构直接返回
    if (res && typeof res.code !== 'undefined') {
      if (res.code === 0) {
        return res
      }
      message.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || 'Error'))
    }
    return res
  },
  (error) => {
    const msg = error.response?.data?.message || error.message || '网络异常，请稍后重试'
    message.error(msg)
    return Promise.reject(error)
  }
)

/* ---------------- 接口封装 ---------------- */

// 健康检查
export const getHealth = () => request.get('/health')

// 登录
export const login = (data) => request.post('/auth/login', data)

// 游客注册
export const register = (data) => request.post('/auth/register', data)

// 当前登录用户
export const getMe = () => request.get('/auth/me')

// 首页数据
export const getHome = () => request.get('/content/home')

// 文档列表（支持过滤）
export const getDocuments = (params) => request.get('/content/documents', { params })

// 关于我们
export const getAbout = () => request.get('/content/about')

// 联系我们
export const getContact = () => request.get('/content/contact')

// 文本采集提交
export const submitCollection = (data) => request.post('/content/collection', data)

// 审核列表（支持 status 过滤：pending / approved / rejected）
export const getSubmissions = (params) => request.get('/content/submissions', { params })

// 审核操作：action 为 approve 或 reject
export const reviewSubmission = (id, data) => request.post(`/content/submissions/${id}/review`, data)

// 游客留言列表（管理员）
export const getMessages = (params) => request.get('/content/messages', { params })

// 标记留言已读 / 未读（管理员）
export const updateMessageStatus = (id, status) => request.post(`/content/messages/${id}/status`, { status })

// 删除文档（管理员）
export const deleteDocument = (id) => request.delete(`/content/documents/${id}`)

// 附件地址：审核附件需携带 token，文档附件公开
export const submissionFileUrl = (id) => `https://zijinkuanye222-production-c7ff4774.up.railway.app/api/content/submissions/${id}/file?token=${encodeURIComponent(localStorage.getItem('zj_token') || '')}`
export const documentFileUrl = (id) => `https://zijinkuanye222-production-c7ff4774.up.railway.app/api/content/documents/${id}/file`

// 联系留言提交
export const submitContact = (data) => request.post('/content/contact', data)

export default request
