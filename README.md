<img src="docs/readme/banner.png" width="100%" alt="MangaBox">

<h1 align="center">Твоя манхва. Всегда с тобой.</h1>

<p align="center">
  <a href="https://honeytony.github.io/manga-box/"><img src="docs/readme/reader.svg" width="220" alt="Открыть MangaBox"></a>
  <a href="https://github.com/honeytony/manga-box/actions/workflows/leveling.yml"><img src="docs/readme/android.svg" width="220" alt="Сборки Android"></a>
</p>

<p align="center">MangaBox — читалка манхвы для Android, iPhone и браузера.<br>Импортируй файл <code>.webtoon</code> и читай без интернета и регистрации.</p>

<p align="center">
  <a href="docs/readme/shelf.png"><img src="docs/readme/shelf.png" width="31%" alt="Библиотека с обложками и описаниями"></a>
  <a href="docs/readme/book.png"><img src="docs/readme/book.png" width="31%" alt="Карточка серии и список глав"></a>
  <a href="docs/readme/page.png"><img src="docs/readme/page.png" width="31%" alt="Страница в режиме чтения"></a>
</p>
<p align="center"><sub>Веб-версия в мобильном режиме. Серии на скриншотах вымышлены и в комплект не входят.</sub></p>

<img src="docs/readme/divider.svg" width="100%" alt="">

## Возможности

<p align="center">
  <img src="docs/readme/offline.svg" width="48%" alt="Читай без интернета">
  <img src="docs/readme/library.svg" width="48%" alt="Собирай свою коллекцию"><br>
  <img src="docs/readme/progress.svg" width="48%" alt="Продолжай с места остановки">
  <img src="docs/readme/import.svg" width="48%" alt="Добавляй серию одним файлом">
</p>

## Быстрый старт

<table>
<tr>
<td width="76%" valign="middle">

### 01 / Открой MangaBox

Запусти [веб-версию](https://honeytony.github.io/manga-box/) или установи приложение. Инструкции для Android и iPhone — ниже.

### 02 / Добавь серию

Нажми **«Импорт»** и выбери файл `.webtoon` без распаковки. Оставь читалку открытой, пока в библиотеке не появится обложка.

### 03 / Читай

Нажми на обложку и выбери главу. В следующий раз нажми **«Продолжить»**, чтобы вернуться к месту остановки.

</td>
<td width="24%" align="center"><img src="docs/readme/side.webp" width="100%" alt="Чтение в метро"></td>
</tr>
</table>

## Установка

<details>
<summary><strong>Android 7 и новее · ARM64</strong></summary>

1. Войди в GitHub и открой [сборки Android](https://github.com/honeytony/manga-box/actions/workflows/leveling.yml).
2. Выбери свежий успешный запуск. В разделе **Artifacts** скачай **MangaBox-ARM64**. Сборка хранится 30 дней.
3. Распакуй ZIP и установи на телефон `MangaBox.apk`. Файл книги распаковывать не нужно.

Если у тестовой версии другая подпись, установить обновление поверх неё не получится. Удаление приложения сотрёт локальные данные.

</details>

<details>
<summary><strong>iPhone · установка через Safari</strong></summary>

1. Открой [MangaBox](https://honeytony.github.io/manga-box/) в Safari и выбери **«Поделиться» → «На экран Домой»**.
2. Запусти читалку с новой иконки при подключённой сети. Дождись загрузки, закрой приложение и проверь запуск в авиарежиме.
3. Сохрани `.webtoon` в «Файлы» на iPhone. Если книга в iCloud, сначала скачай её на устройство.
4. Импортируй книгу в приложение с домашнего экрана. У Safari и установленной версии могут быть разные хранилища.

</details>

## Вопросы и ответы

<details>
<summary><strong>Где взять книгу? Подойдут ZIP, CBZ или PDF?</strong></summary>

Попроси у автора или издателя совместимый файл `.webtoon`. MangaBox поддерживает издания Senkuro Library v2 и оригинальный `Leveling.webtoon`. Обычные ZIP, CBZ и PDF открыть нельзя. Смена расширения не преобразует книгу.

</details>

<details>
<summary><strong>Что делать, если импорт прервался или не хватает места?</strong></summary>

Освободи место для архива и распакованных страниц, затем снова выбери тот же файл. Читалка проверит архив и пропустит уже сохранённые страницы. Для оригинального издания Leveling оставь около 3 ГБ. Для других серий объём зависит от размера книги.

</details>

<details>
<summary><strong>Можно ли добавить новые главы к уже загруженной серии?</strong></summary>

Повторный импорт серии с тем же идентификатором заменяет список глав. Выбери полное издание со всеми главами, которые хочешь оставить в библиотеке.

</details>

<details>
<summary><strong>Где хранится прогресс и можно ли удалить исходный файл?</strong></summary>

Позиция чтения и прочитанные главы хранятся на устройстве отдельно для каждой серии. После импорта можно читать без исходного файла. Сохрани резервную копию книги на случай переустановки или очистки данных сайта. На iPhone система иногда освобождает место таким способом.

</details>

<img src="docs/readme/divider.svg" width="100%" alt="">

<p align="center">
  <a href="docs/format.md">Формат .webtoon и Leveling</a> ·
  <a href="docs/development.md">Сборка и разработка</a> ·
  <a href="https://github.com/honeytony/manga-box/issues">Сообщить об ошибке</a>
</p>

<img src="docs/readme/footer.webp" width="100%" alt="Ночной город под красной луной">
