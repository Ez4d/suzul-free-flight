# Suzul — Free Flight

**Glide, explore, and watch the sunset.** Suzul is a relaxing paper-plane flight
game where you soar freely over islands, clouds, and sunsets. There are no
missions, leaderboards, or time limits: choose your own route and enjoy the view.

Available for Windows, Android, and the web. The game works offline and has no
accounts, ads, or in-game purchases. The game interface is in English.

## Screenshots

### Gameplay

| Home screen | In flight |
|---|---|
| ![Web edition — home screen](Screenshots/web-home-desktop.png) | ![Web edition — gameplay](Screenshots/web-gameplay-desktop.png) |

### Mobile and desktop

| Mobile home screen | Mobile gameplay | Pause screen |
|---|---|---|
| ![Mobile home screen](Screenshots/web-home-mobile.png) | ![Mobile gameplay](Screenshots/web-gameplay-mobile.png) | ![Pause screen](Screenshots/web-pause-desktop.png) |

| Settings | Windows app |
|---|---|
| ![Settings screen](Screenshots/web-settings-desktop.png) | ![Windows home screen](Screenshots/desktop-packaged-home.png) |

More screenshots, mobile portrait views, and different lighting conditions are
available in [`Screenshots/`](Screenshots/).

## Downloads

- **Web:** Open `Web/index.html` in a modern browser. The game files are included
  in the project, so you can play offline after downloading it. To install it as
  a PWA and enable its offline cache, serve the folder over HTTPS or localhost.
- **Windows:** [Download the installer](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-Setup-1.0.0.exe)
  or [download the portable edition](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-Portable-1.0.0.exe).
  The portable edition needs no installation; the installer installs the game
  for your Windows user account.
- **Android:** [Download the APK](https://github.com/Ez4d/suzul-free-flight/releases/download/v1.0.0/Suzul-v1.0.0.apk),
  or open `Android/Suzul-v1.0.0.apk` on your phone. Android may ask you to allow
  installation from unknown sources for your file manager.

Find every edition on the
[GitHub Releases page](https://github.com/Ez4d/suzul-free-flight/releases/latest).

Windows packages are unsigned, so SmartScreen may show an unknown-publisher
warning. The Android APK is signed with a self-signed key. Signing keys and
passwords are not included in this repository.

> **Android testing note:** The APK and its web content were checked with local
> tests, but were not verified on a physical device or emulator. Testing on
> target devices is recommended before wider distribution.

## Controls

| Action | Windows / keyboard | Phone / touch |
|---|---|---|
| Steer | `W A S D` or arrow keys | Joystick on the left side |
| Boost | Hold `Space` | Hold the boost button on the right |
| Change camera | `C` | On-screen game controls |
| Show/hide interface | `H` | Settings |
| Pause/resume | `Esc` or `P` | Android Back button |
| Toggle fullscreen | `F11` or `Alt+Enter` | Device display settings |

Camera options include chase, close-follow, and first-person views.

## Build from source

Development source code and build tools are in `Source/`. Windows desktop
development requires Node.js 24 and npm dependencies installed from `Source/`.
Android builds also require JDK 17 or later and Android SDK Platform 34.

```powershell
cd Source
npm ci
npm run build:web
npm run test:web
```

Other available commands:

```powershell
npm start                 # Launch the Windows development edition
npm run build:desktop     # Build the Windows installer and portable edition
npm run build:android     # Build a signed Android APK
npm run build:all         # Build web, Windows, and Android editions in order
```

The web tests require a Chromium installation available to Playwright. To use a
specific browser location, set the `CHROME_PATH` environment variable.

To rebuild a signed Android edition, configure Android signing properties and
your own keystore locally. Do not add signing secrets to the repository. Build
scripts and additional details are in `Source/tools/`.

## Repository layout

```text
Android/       Android APK distribution file
PC/            Local Windows packages (not committed to Git)
Screenshots/   Screenshots captured from the game
Source/        Electron, Android WebView, web source, and build tools
Web/           Single-page web game and PWA files
```

Windows `.exe` packages are larger than GitHub's 100 MB file limit, so they are
not stored in Git history. Downloadable Windows builds are published under
GitHub **Releases**.

## Privacy and permissions

The game is designed to work offline. The Android app does not request internet
permission. The game requires no account, ads, analytics/tracking, or online
services. The Windows app does not connect to the network for gameplay.

## License and credits

Suzul uses a custom, restrictive license: you may download, play, and share a
free, unmodified copy, but you may not sell it, rebrand it, claim it as your
own, or use its name or visuals to market your own work. This is not an
OSI-approved Open Source license. Read [`LICENSE`](LICENSE) for the full terms
and Turkish explanation. Third-party components retain their own licenses;
Three.js and Outfit font notices are included in `Source/web/index.html`.
