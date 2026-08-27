@echo off
title Qurilish Nazorati 161 - Server Startup
echo ========================================================
echo  QURILISH NAZORATI VA MONITORING TIZIMI (161 OB'YEKT)
echo ========================================================
echo.
echo Server ishga tushirilmoqda...
echo Server URL: http://localhost:5050
echo Cloud/LAN:  http://0.0.0.0:5050
echo.

if exist "C:\Users\USER\AppData\Local\OpenAI\Codex\runtimes\cua_node\57937f104cca4dc5\bin\node.exe" (
  "C:\Users\USER\AppData\Local\OpenAI\Codex\runtimes\cua_node\57937f104cca4dc5\bin\node.exe" server.js
) else if exist "C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe" (
  "C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe" server.js
) else (
  node server.js
)

pause
