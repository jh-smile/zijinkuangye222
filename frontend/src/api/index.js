import axios from 'axios'
import { message } from 'antd'

// 后端地址集中配置：优先读取环境变量，本地开发走 Vite 代理，线上使用 Railway 后端
const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const API_BASE_URL = (
  configuredBaseUrl ||
  (import.meta.env.DEV ? '/api' : 'https://zijinkuangyehouduan.up.railway.app/api')
).replace(/\/+$/, '')

const request = axios.create({
  baseURL: API_BASE_URL,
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
  async (error) => {
    let serverMessage = error.response?.data?.message
    const payload = error.response?.data
    // 附件接口使用 blob 响应，失败时需从 blob 中读取后端的错误信息
    if (!serverMessage && typeof Blob !== 'undefined' && payload instanceof Blob && payload.type.includes('application/json')) {
      try {
        serverMessage = JSON.parse(await payload.text()).message
      } catch {
        // 无法解析时使用下面的通用错误信息
      }
    }
    const msg = serverMessage || error.message || '网络异常，请稍后重试'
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

// 审核附件通过请求头携带 token 下载，避免把登录凭证拼接到 URL 中
export const getSubmissionFile = (id) => request.get(`/content/submissions/${id}/file`, { responseType: 'blob' })

// 文档附件公开
export const documentFileUrl = (id) => `${API_BASE_URL}/content/documents/${id}/file`

// 联系留言提交
export const submitContact = (data) => request.post('/content/contact', data)

export default request
