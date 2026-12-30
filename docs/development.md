# Разработка MangaBox

[К README](../README.md) · [Формат архива](format.md)

## Локальная сборка

Node.js 22.14+ или 24, `npm ci`, Python 3, JDK 17 в PATH, Android SDK 36 с NDK 27.1.12297006 и CMake 3.22.1. Для Android используется собственный нативный модуль. Expo Go его не содержит. Не перезаписывайте android через prebuild --clean.

1. `npm run prepare-build` создаёт library и каталог из assets/manga. При изменении нарезки используйте чистую выходную папку.
2. `python scripts/pack.py` собирает Leveling.webtoon и src/utils/checks.json. Это ZIP STORE v1. Первыми идут manifest.json и chapters.json, затем `chapters/<номер>/<страница>` в порядке каталога. Обе версии проверяют размер и CRC32 по встроенному каталогу. Произвольные ZIP не поддерживаются. Для других серий используйте формат v2.
3. `npm run build:web` создаёт dist для локального тестирования.
4. В PowerShell запустите .\scripts\build-apk.ps1. При выпуске обновления увеличьте versionCode в android/app/build.gradle. При замене существующих страниц измените версию локального хранилища в storage.js, LibraryImport.kt и storage.web.js, затем пересоберите обе версии.

Сохраните защищённую резервную копию signing/reader.jks и signing/password.txt. Этот ключ нужен для обновления уже установленного локального APK. Не передавайте его читателям.
Для полной проверки PWA установите npm install --no-save playwright-core и запустите node scripts/test-offline.js с установленным Chrome. Тесту требуется примерно 1,5 ГБ свободного места во временном профиле.

## GitHub Actions и публикация

[Читалка](https://honeytony.github.io/manga-box/) · [Сборки Android и PWA](https://github.com/honeytony/manga-box/actions/workflows/leveling.yml)

Общие исходники находятся в main. После push с изменениями кода запускаются две независимые сборки. Обновления только Markdown пропускаются. Для ручной сборки выберите Actions → процесс из файла `leveling.yml` → Run workflow → main.

- web и pages собирают dist и публикуют его на GitHub Pages. В Settings → Pages источником должен быть GitHub Actions.
- android собирает ARM64 без ключа. sign подписывает APK в отдельном окружении android-release, проверяет сертификат и сохраняет результат на 30 дней. Войдите в GitHub, откройте завершённый запуск и скачайте Artifacts → MangaBox-ARM64. Распакуйте ZIP и установите MangaBox.apk. Служебный unsigned-arm64 для установки не подходит.
- Код версии Android в Actions равен номеру запуска плюс 3. Для нового номера нужен новый запуск. Не запускайте повторно старую публикацию после более свежей.
- Для сборки существующей библиотеки достаточно npm ci и исходников. Файл Leveling.webtoon распространяется отдельно. Для создания нового архива нужны локальные оригиналы.

Приватные данные подписи хранятся в секретах окружения android-release (READER_KEYSTORE_B64 и READER_PASS), доступ ограничен веткой main. Никогда не добавляйте в Git ключи, пароли и архивы библиотеки.
