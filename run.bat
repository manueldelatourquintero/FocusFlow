@echo off
echo ========================================================
echo FocusFlow — Servidor Local de Desarrollo (Rerquitecturado)
echo ========================================================
echo Iniciando servidor local en http://localhost:8000...
echo Presiona Ctrl+C en esta consola para apagar el servidor.
echo.
start "" "http://localhost:8000"
python -m http.server 8000
