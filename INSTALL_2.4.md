# БАЗА. Ё. 2.4

Накопительный патч с предыдущими обновлениями; предназначен для рабочей копии 2.3. Не заменяет полный репозиторий. Перед установкой экспортируйте старый прогресс и сделайте копию папки. Распакуйте с заменой файлов; сохраните .git, портрет Пушкина, остальные исходники и существующее хранилище браузера. Соберите PWA и проверьте полный набор тестов перед публикацией. Новый модуль контрольных работ имеет собственный экспорт и импорт; общий экспорт прогресса не включает его. 

Команды выполнять по одной:

```powershell
cd "D:\Users\User\Desktop\baza-russian"
```

```powershell
npm.cmd run pwa:build
```

```powershell
npm.cmd test
```

```powershell
node scripts/audit-quality.mjs --strict
```

```powershell
.\start.bat
```

После локальной приёмки:

```powershell
git status
```

```powershell
git add -A
```

```powershell
git commit -m "v2.4 - Independent skill assessments and spaced retrieval"
```

```powershell
git push
```
