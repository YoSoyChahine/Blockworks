@echo off
cd /d "%~dp0"
where git >nul 2>nul || goto nogit
findstr /c:".env" .gitignore >nul 2>nul || goto noignore
git config user.name >nul || goto noid
git config user.email >nul || goto noid
if not exist .git git init -q && git symbolic-ref HEAD refs/heads/main && git remote add origin https://github.com/YoSoyChahine/Blockworks.git
git fetch -q origin || goto fail
git rev-parse --verify -q origin/main >nul && git reset -q origin/main
git add --ignore-removal .
git diff --cached --quiet && goto nothing
git commit -q -m "Actualizacion %date% %time%" || goto fail
git push -u origin main || goto fail
echo Listo, la actualizacion ya esta en GitHub.
goto end
:nothing
echo No hay cambios para subir.
goto end
:nogit
echo Instala Git desde https://git-scm.com/download/win y volve a abrir este archivo.
goto end
:noignore
echo Falta el archivo .gitignore. No se sube nada para proteger tus claves.
goto end
:noid
echo Configura Git una sola vez desde CMD:
echo   git config --global user.name "TuNombre"
echo   git config --global user.email "tu@email.com"
goto end
:fail
echo Hubo un error. Copia el mensaje de arriba y pasaselo a Claude.
:end
pause
