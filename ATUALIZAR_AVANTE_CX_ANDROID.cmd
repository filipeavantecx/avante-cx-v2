@echo off
setlocal

set ROOT=E:\avante-cx-v3
set ANDROID=%ROOT%\android
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
set PATH=%JAVA_HOME%\bin;%PATH%

echo.
echo ==========================================
echo   AVANTE CX - ATUALIZAR APP ANDROID
echo ==========================================
echo.

cd /d "%ROOT%" || goto :erro

echo [1/6] Atualizando branch avante-cx-v3...
git checkout avante-cx-v3 || goto :erro
git pull origin avante-cx-v3 || goto :erro

echo.
echo [2/6] Atualizando dependencias...
npm install || goto :erro

echo.
echo [3/6] Gerando build web...
npm run build || goto :erro

echo.
echo [4/6] Sincronizando com Android/Capacitor...
call .\node_modules\.bin\cap.cmd sync android || goto :erro

echo.
echo [5/6] Limpando projeto Android...
cd /d "%ANDROID%" || goto :erro
call gradlew clean || goto :erro

echo.
echo [6/6] Gerando APK debug atualizado...
call gradlew assembleDebug || goto :erro

echo.
echo ==========================================
echo   ATUALIZACAO CONCLUIDA COM SUCESSO
echo ==========================================
echo.
echo APK:
echo %ANDROID%\app\build\outputs\apk\debug\app-debug.apk
echo.
pause
exit /b 0

:erro
echo.
echo ==========================================
echo   ERRO DURANTE A ATUALIZACAO
echo ==========================================
echo.
echo Revise a mensagem acima.
pause
exit /b 1
