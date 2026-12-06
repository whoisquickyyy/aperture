<div align="center">

<img src="docs/icon.png" width="110" alt="aperture" />

# aperture

лёгкий менеджер разрешений, герцовки и дисплейных пресетов для windows

[![версия](https://img.shields.io/badge/версия-0.1.0-991B1B?style=flat-square)](https://github.com/whoisquickyyy/aperture/releases)
[![статус](https://img.shields.io/badge/статус-релиз-EAEAEA?style=flat-square&labelColor=0E0E0E)](https://github.com/whoisquickyyy/aperture/releases)
[![платформа](https://img.shields.io/badge/платформа-windows-262626?style=flat-square)](#сборка)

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

---

## возможности

- **карта топологии в реальном времени** — схематичное отображение всех подключённых мониторов (`MON_01`, `MON_02`), текущего разрешения, герцовки, масштаба и ориентации; отключённые экраны показываются со штриховкой
- **пресеты в один клик** — сохранение текущей конфигурации (`[ + СНИМОК_СОСТОЯНИЯ ]`), моментальное переключение через `[ ВНЕДРИТЬ ]` или системный трей
- **готовые профили под игры** — встроенные пресеты для `CS2` (`1280×960 [4:3]`), `Valorant` (`1920×1080 [16:9]`), `Fortnite` (`1600×900 / 1720×1080`) и `PUBG` (`1728×1080 [16:10]`) с быстрым выбором популярных про-разрешений прямо на карточке
- **автоматические `.exe`-хуки** — фоновый демон отслеживает запуск игры и сам применяет связанный пресет, а после выхода возвращает рабочий стол обратно
- **защитный 10-секундный откат** — если новый режим не поддерживается монитором и экран погас, через 10 секунд прежние настройки вернутся автоматически
- **системный трей и минимальный вес** — ~20–30 МБ ОЗУ, сворачивание в трей по кнопке `×`, быстрое переключение профилей из меню трея
- **эстетика dark cyber-brutalism** — строгий монохром `#050505 / #0E0E0E`, плёночный шум, угловые метки `+`, загрузка своего ч/б или манга-фона (`0%–20%`), языки **RU / EN**
- **автообновление** — встроенный апдейтер Tauri v2 проверяет новые релизы на GitHub и обновляет приложение в один клик

## стек

| слой | технологии |
| --- | --- |
| **бэкенд** | Rust, Tauri v2, `windows` crate (`ChangeDisplaySettingsExW`, `EnumDisplayDevicesW`, `EnumDisplaySettingsW`, `QueryDisplayConfig`, `CreateToolhelp32Snapshot`) |
| **фронтенд** | React 19, TypeScript, Tailwind CSS v4, JetBrains Mono |
| **релизы и апдейты** | GitHub Actions (`tauri-action`), `tauri-plugin-updater` (`latest.json` + подпись минисигн) |

## сборка

```powershell
git clone https://github.com/whoisquickyyy/aperture.git
cd aperture
npm install
npm run tauri dev
```

Для продакшн-сборки установщика (`.exe` / `.msi`):

```powershell
npm run tauri build
```

## релизы и автообновление

Публикация новой версии происходит автоматически при пуше тега `v*` (например `v0.1.1`):

```powershell
git tag v0.1.0
git push origin v0.1.0
```

Workflow [release.yml](.github/workflows/release.yml) собирает установщик Windows, подписывает артефакты ключом `TAURI_SIGNING_PRIVATE_KEY` и публикует `latest.json` в GitHub Releases.
