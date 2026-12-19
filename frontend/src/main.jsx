import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import 'antd/dist/reset.css'
import App from './App'
import './style.css'

createRoot(document.getElementById('app')).render(
  <ConfigProvider
    locale={zhCN}
    theme={{
      algorithm: theme.darkAlgorithm,
      token: {
        colorPrimary: '#c9a96a',
        colorInfo: '#c9a96a',
        colorSuccess: '#76b99a',
        colorWarning: '#d8b66a',
        colorError: '#e38b8b',
        colorBgBase: '#090b14',
        colorBgContainer: '#121522',
        colorBgElevated: '#191c2b',
        colorBorder: 'rgba(210, 190, 150, 0.16)',
        colorBorderSecondary: 'rgba(255, 255, 255, 0.08)',
        colorText: '#f2efe9',
        colorTextSecondary: '#9b9dac',
        colorTextTertiary: '#747787',
        borderRadius: 10,
        fontFamily: "Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif",
        controlHeight: 42
      },
      components: {
        Button: {
          primaryColor: '#14121a',
          primaryShadow: '0 8px 24px rgba(201, 169, 106, 0.18)',
          defaultBg: 'rgba(255, 255, 255, 0.03)',
          defaultBorderColor: 'rgba(255, 255, 255, 0.14)',
          defaultColor: '#e8e5df'
        },
        Card: {
          colorBgContainer: 'rgba(18, 21, 34, 0.78)',
          colorBorderSecondary: 'rgba(255, 255, 255, 0.09)',
          headerBg: 'transparent'
        },
        Input: {
          colorBgContainer: 'rgba(255, 255, 255, 0.035)',
          colorBorder: 'rgba(255, 255, 255, 0.12)',
          activeBorderColor: '#c9a96a',
          hoverBorderColor: '#a68b58',
          activeShadow: '0 0 0 3px rgba(201, 169, 106, 0.08)'
        },
        Select: {
          colorBgContainer: 'rgba(255, 255, 255, 0.035)',
          colorBorder: 'rgba(255, 255, 255, 0.12)',
          optionSelectedBg: 'rgba(201, 169, 106, 0.14)'
        },
        DatePicker: {
          colorBgContainer: 'rgba(255, 255, 255, 0.035)',
          colorBorder: 'rgba(255, 255, 255, 0.12)'
        },
        Menu: {
          darkItemBg: 'transparent',
          darkItemSelectedBg: 'transparent',
          itemBg: 'transparent',
          itemSelectedBg: 'transparent',
          itemColor: '#a9abb8',
          itemSelectedColor: '#e1c384',
          itemHoverColor: '#f2efe9',
          horizontalItemSelectedColor: '#e1c384'
        },
        Pagination: {
          itemBg: 'rgba(255, 255, 255, 0.04)',
          itemActiveBg: 'rgba(201, 169, 106, 0.12)'
        },
        Tag: {
          defaultBg: 'rgba(255, 255, 255, 0.05)',
          defaultColor: '#b9bbc7'
        },
        Upload: {
          colorFillAlter: 'rgba(255, 255, 255, 0.025)'
        }
      }
    }}
  >
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ConfigProvider>
)
