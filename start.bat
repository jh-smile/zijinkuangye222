@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

cd /d "%~dp0"
rem 将 npm 缓存定向到项目本地，避免全局缓存目录无写入权限
set "npm_config_cache=%~dp0.npm-cache"

echo ============================================
echo   紫金矿业跨境合规平台 - 一键启动
echo ============================================
echo.

rem ---------- 1. 后端依赖 ----------
echo [1/4] 检查后端依赖...
if not exist "backend\node_modules" (
  echo   正在安装后端依赖，请稍候...
  pushd "backend"
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo   [错误] 后端依赖安装失败，请检查网络或 npm 配置。
    popd
    pause
    exit /b 1
  )
  popd
  echo   后端依赖安装完成。
) else (
  echo   后端依赖已存在，跳过安装。
)
echo.

rem ---------- 2. 前端依赖 ----------
echo [2/4] 检查前端依赖...
if not exist "frontend\node_modules" (
  echo   正在安装前端依赖，请稍候...
  pushd "frontend"
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo   [错误] 前端依赖安装失败，请检查网络或 npm 配置。
    popd
    pause
    exit /b 1
  )
  popd
  echo   前端依赖安装完成。
) else (
  echo   前端依赖已存在，跳过安装。
)
echo.

rem ---------- 3. 启动后端 ----------
echo [3/4] 启动后端服务（端口 3000）...
start "Zijin-Backend" cmd /k "cd /d "%~dp0backend" && npm start"

rem 等待后端启动
timeout /t 4 /nobreak >nul

rem ---------- 4. 启动前端 ----------
echo [4/4] 启动前端服务（端口 5173）...
start "Zijin-Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo ============================================
echo   启动完成！
echo   后端接口：http://localhost:3000/api/health
echo   前端页面：http://localhost:5173
echo   演示账号：admin / 123456
echo   （关闭弹出的两个窗口即可停止服务）
echo ============================================
start http://localhost:5173

endlocal
exit /b 0
