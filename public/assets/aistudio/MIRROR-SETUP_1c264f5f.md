# Free local phone control and mirroring

The Command Deck opens iPhone or Android control in one **Senzu Phone Control** window. Choose **Control-only digital space** to use the phone-shaped control surface without screen sharing. Choose **Mirror + control in this window** to replace that surface with the phone's live screen. The phone model is detected when possible and confirmed at startup; you can change it from **Confirm phone model / size**.

These setup steps describe the Windows desktop build. For the Mac browser package and its macOS mirroring options, see [MAC-README.md](MAC-README.md).

## iPhone

1. Click **iPhone control** in the hub.
2. Connect the unlocked iPhone by USB, tap **Trust This Computer**, and make sure Developer Mode is on. If its switch is missing, click **Show Developer Mode setting** in Senzu Phone Control, then enable it in **Settings → Privacy & Security → Developer Mode** and restart the iPhone.
3. Click **Mirror + control in this window**. On first use, Senzu prepares the free iPhone tools and downloads the matching Apple developer image. Keep the phone connected and unlocked while it prepares.
4. When the live screen appears, click and drag directly on it. This iOS 27+ CoreDevice mode sends native touch and does not use AssistiveTouch or the Bluetooth mouse. iOS versions earlier than 27 do not provide this HD stream.
5. Press **Ctrl+Alt+Esc** to stop the mirror and return to the control-only space.

Control-only mode remains available separately: click **Start Bluetooth mouse**, pair Senzu in iPhone **Settings → Bluetooth**, then enable **AssistiveTouch** and select Senzu under **Devices**. The mirror currently starts over USB; wireless pairing is not available in this Windows build.

Use **Win+Shift+S** for Windows Snipping Tool. Share the screen with Senzu Ledger by selecting the Senzu Phone Control window in its screen-sharing prompt.
## Android

Senzu includes the official Windows build of scrcpy, a free open-source Android mirror that accepts mouse and keyboard input. Android requires Android 5.0 or later and USB debugging for this connection.

1. On the phone, open **Settings → About phone** and tap **Build number** seven times to enable Developer options. The menu path varies by manufacturer.
2. In **Developer options**, enable **USB debugging**.
3. Connect the unlocked phone to the PC with a USB data cable. Approve the **Allow USB debugging?** prompt on the phone.
4. Click **Mirror Android** in the hub. Senzu detects the Android model and asks you to confirm it. The live scrcpy screen appears inside Senzu Phone Control and uses scrcpy's native mouse mapping. If you choose control-only mode, pair the PC as a Bluetooth mouse from Android Bluetooth settings.

The included scrcpy runtime also supports paired ADB over Wi-Fi. Some manufacturers require an additional **USB debugging (Security settings)** option for mouse input. The runtime is from the official [Genymobile scrcpy project](https://github.com/Genymobile/scrcpy) and includes its Apache 2.0 license in `AndroidMirror\LICENSE.txt`.

## Automatic screen analysis

In Senzu Ledger, open **Import a box → Share mirror window**, then choose **Senzu Phone Control** in the browser's screen-sharing prompt. Click **Capture & Scan Now** when the phone screen is ready. The analyzer freezes a preview, runs OCR, and shows likely character matches. Compare the preview and card art; select only matches you recognize, then confirm. If one character is clear, it can also read a visible level or Super Attack level.

The browser requires a fresh screen/window selection each time. OCR runs locally after the OCR engine and English model download on first use. Character box grids often show artwork without names, so open a unit detail screen for text analysis; this tool does not identify icon-only card art.

## Updates and privacy

**Update-Dokkan-Mirror.cmd** downloads the latest portable MirrorSim release from the project's official GitHub release and checks its published SHA-256 checksum. Mirror traffic and screenshots stay on your devices/local network. The Dokkan box builder does not log in to the game or read account credentials.

The Command Deck, launcher, and PC mouse bridge are custom code in this folder. The AirPlay receiver is the separate free/open-source [MirrorSim project](https://github.com/Mahcks/MirrorSim); Android mirroring is the separate free/open-source [scrcpy project](https://github.com/Genymobile/scrcpy). Their license notices are included with their files. The launcher does not open a Store app.

Use **Share deck** in the Command Deck to create one setup EXE with the complete app and upstream license notices in **Documents\Senzu Shareables**. It leaves out personal shortcut files and build cache. Recipients double-click the EXE, choose Install, and get their own Desktop shortcut and app copy.

To rebuild the mouse bridge from `Program.cs`, run `SenzuMouseBridge\Build.cmd`. It uses the free Microsoft Windows SDK compile-time reference package from NuGet; the built app does not install the SDK package system-wide.
