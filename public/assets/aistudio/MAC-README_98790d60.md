# Senzu Mac Edition

Senzu Mac Edition runs the Senzu Ledger in your Mac's browser. The iPhone remains the game device; this package is for the computer, not iOS. The ZIP includes a lightweight `Senzu Ledger.app` launcher and the browser files. The launcher is unsigned and not notarized.

## Start Senzu Ledger

1. Unzip `Senzu-Mac.zip` and keep the files together.
2. Double-click `Senzu Ledger.app`. It opens the bundled Ledger files in your default browser. If macOS blocks the unsigned first launch, Control-click the app and choose **Open**. `Start-Senzu-Mac.command` and opening `Senzu Ledger.app/Contents/Resources/index.html` are alternatives.
3. Your roster and teams are stored in that browser on that Mac. Use **Backup / export** before moving the app or changing browsers.
4. Use the **CURSOR** menu in the top-right to choose the chunky Senzu cursor skin or return to the system cursor.

## iPhone screen on Mac

In the EU, Apple's interactive **iPhone Mirroring** feature is currently unavailable. Outside the EU, it requires macOS Sequoia 15 or later on a supported Mac and iOS 18 or later; use `Open-iPhone-Mirroring.command` to open it when available. See [Apple's current requirements](https://support.apple.com/en-euro/120421).

For screen viewing in the EU, turn on **System Settings → General → AirDrop & Continuity → AirPlay Receiver**, then on iPhone open Control Center → **Screen Mirroring** and choose the Mac. AirPlay shows the phone screen; use the iPhone's touchscreen to play. Apple lists the supported Mac models and setup in its [AirPlay to Mac guide](https://support.apple.com/en-euro/108046).

For the Ledger's live screen analyzer, choose **Import a box → Share mirror window** and select the iPhone mirror window or display. Screen sharing requires a browser that supports display capture.

## Android screen on Mac

Senzu uses the free, open-source scrcpy project for Android mirroring and mouse/keyboard control. Enable Developer options and USB debugging on Android, connect by USB, and approve the phone's prompt. Install the official macOS scrcpy build or use Homebrew, following [scrcpy's macOS guide](https://github.com/Genymobile/scrcpy/blob/master/doc/macos.md). The optional `Start-Android-Mirror.command` launches `scrcpy` when it is installed.

## What's different from Windows

This package includes the browser-based Ledger and Mac launch instructions. It excludes the Windows WPF hub, Windows Bluetooth AssistiveTouch bridge, MirrorSim Windows receiver, and Windows scrcpy binaries. iPhone control on Mac depends on Apple's iPhone Mirroring feature where it is available; in the EU, AirPlay Receiver is view-only. Android control uses the official scrcpy Mac build.

The Mac package contains no roster data. It makes no game login and does not access account credentials. The optional card catalog and OCR engine require an internet connection the first time they are used.
