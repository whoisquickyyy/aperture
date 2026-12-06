<div align="center">

<img src="docs/icon.png" width="110" alt="aperture" />

# aperture

лёгкий менеджер разрешений, герцовки и дисплейных пресетов для windows

[![версия](https://img.shields.io/badge/версия-0.1.0-991B1B?style=flat-square)](https://github.com/whoisquickyyy/aperture/releases)
[![статус](https://img.shields.io/badge/статус-бета-orange?style=flat-square)](https://github.com/whoisquickyyy/aperture/releases)
[![платформы](https://img.shields.io/badge/платформы-windows-lightgrey?style=flat-square)](#сборка)

[![tauri](https://img.shields.io/badge/tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://tauri.app)
[![react](https://img.shields.io/badge/react-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![typescript](https://img.shields.io/badge/typescript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![rust](https://img.shields.io/badge/rust-stable-000000?style=flat-square&logo=rust&logoColor=white)](https://www.rust-lang.org)

[![последний коммит](https://img.shields.io/github/last-commit/whoisquickyyy/aperture?style=flat-square&label=последний%20коммит)](https://github.com/whoisquickyyy/aperture/commits)
[![релиз](https://img.shields.io/github/v/release/whoisquickyyy/aperture?style=flat-square&label=релиз)](https://github.com/whoisquickyyy/aperture/releases)

</div>

<div align="center">

<table>
<tr>
<td width="50%"><img src="docs/screenshots/main.png" alt="главный экран" /></td>
<td width="50%"><img src="docs/screenshots/capture.png" alt="создание пресета" /></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/settings.png" alt="настройки" /></td>
<td width="50%"><img src="docs/screenshots/guide.png" alt="справка" /></td>
</tr>
</table>

</div>

приложение управляет дисплеями напрямую через собственное rust-ядро: интерфейс вызывает
tauri-команды, а бэкенд работает с win32 display api, nvapi и windows core audio.
все пресеты, настройки и статистика переключений хранятся локально в `AppData` и
переносятся между запусками.

## что внутри

### карта топологии и пресеты

- живая схема всех подключённых мониторов (`MON_01`, `MON_02`) с текущим разрешением,
  герцовкой, масштабом, ориентацией и отметкой основного экрана (`PRI`)
- физически подключённые, но отключённые от рабочего стола мониторы не пропадают с карты,
  а отображаются с диагональной штриховкой
- снимок текущего состояния (`[ + СНИМОК_СОСТОЯНИЯ ]`) и применение любого пресета
  в один клик (`[ ВНЕДРИТЬ ]`)
- защитный **10-секундный откат**: если новый режим не поддерживается монитором и экран
  погас, через 10 секунд прежние настройки вернутся автоматически

### игры и автохуки (.exe)

- готовые профили для `CS2` (`1280×960 [4:3]`), `Valorant` (`1920×1080 [16:9]`),
  `Fortnite` (`1920×1080 / 1720×1080`) и `PUBG` (`1728×1080 [16:10]`)
- выбор популярных про-разрешений прямо на карточке с автоматическим бейджем формата
  (`4:3`, `16:9`, `16:10`, `21:9`)
- фоновый процесс-вотчер (`CreateToolhelp32Snapshot`) отслеживает запуск привязанного
  `.exe` (можно выбрать из списка запущенных процессов) и сам включает нужный пресет
- при закрытии игры демон автоматически возвращает стоковый профиль `WORK_NATIVE`

### цвет, hdr, dpi и звук

- управление **digital vibrance** (`0%–100%`) через `nvapi64.dll` на видеокартах nvidia —
  повышает насыщенность в игре и возвращает `50%` на рабочем столе
- сохранение и переключение **масштаба windows (dpi 100%–200%)** и состояния **hdr**
  для каждого монитора отдельно
- привязка **аудиоустройства вывода** (наушники / колонки) к пресету через windows core audio

### хоткеи, трей и кастомизация

- глобальные горячие клавиши `Ctrl+Alt+0..9` для мгновенного переключения пресетов прямо
  из игры без `Alt+Tab`
- системный трей с быстрым меню профилей и сворачиванием вместо закрытия (~20–30 мб озу)
- автозапуск с windows и опция старта сразу в трей (`--minimized`)
- эстетика dark cyber-brutalism (`#050505 / #0E0E0E`), загрузка своего ч/б или
  манга-фона (`0%–20%`), переключение языка **RU / EN** и автообновление через github releases

## сборка

### windows

нужны node 22+, rust stable; webview2 в windows 10/11 есть из коробки.

```bash
npm install
npm run tauri dev      # разработка
npm run tauri build    # релиз + установщики (.exe / .msi)
```

готовые установщики лежат в
[releases](https://github.com/whoisquickyyy/aperture/releases/latest).
обновление с прошлых версий — через встроенный апдейтер.

## что стоит учитывать

- управление digital vibrance работает на видеокартах nvidia через `nvapi64.dll`; на amd
  и intel параметр безопасно пропускается
- нестандартные растянутые разрешения (например, `1280×960` или `1728×1080`) должны быть
  добавлены в драйвере видеокарты / edid монитора, иначе windows вернёт ошибку режима
- переключение аудиоустройства использует системный com-интерфейс `IPolicyConfig` в windows
