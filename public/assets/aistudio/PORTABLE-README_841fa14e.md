# Senzu Command Deck — single-file app

Double-click **Senzu-Command-Deck.exe** to open Setup. Choose **Install** and a parent folder (the default creates hidden **Documents\.SenzuCommandDeck**), or choose **Repair** or **Uninstall** for the existing copy. Install and Repair create the Desktop shortcut and open the Command Deck. Uninstall removes the app files and shortcut, while leaving the roster stored in the browser.

The Desktop shortcut launches the extracted app copy from its stable Documents support folder, so moving or deleting the original EXE does not break the shortcut. The EXE also runs directly from a USB drive or another folder.

The app is for Windows 10 or later, 64-bit. It does not include anyone's Dokkan account data. Your box is stored in that person's browser profile; use **Backup / export** in Senzu Ledger to move a box as a separate JSON file.

## Live screen analyzer

Connect a phone mirror, then open the Senzu Ledger box builder and choose **Import a box → Share mirror window**. Choose the MirrorSim or Senzu Android Mirror window in the browser's screen-sharing prompt. When the screen is ready, click **Capture & Scan Now**. A scouter-style lock animation highlights likely matches; compare the frozen preview and character art, then select only the correct cards. Open a character detail screen for the best chance of reading a name, level, or Super Attack value.

Screen sharing requires a fresh browser selection each time. The OCR work runs on the PC; the screen frames are not uploaded. The OCR engine and English data are fetched from their public CDN the first time OCR is used, so that first use needs an internet connection. A box grid showing only card artwork cannot be reliably identified by text OCR.

## Mirroring and licenses

MirrorSim and the official scrcpy Android mirror are included as separate, unmodified portable apps with their upstream license files. Windows may show a SmartScreen warning for unsigned executables.

The optional iPhone mouse bridge needs a Bluetooth adapter that supports BLE peripheral mode and iPhone AssistiveTouch. Android mirror control needs USB debugging enabled and approved on the phone. The optional card catalog and OCR engine need internet access.

Use **Share deck** inside the Command Deck to build another setup EXE in **Documents\Senzu Shareables**, open its location, open WhatsApp Web, copy its path, or start the separate roster export flow. Send the executable over WhatsApp or USB. Windows cannot send directly through AirDrop; move the file to an Apple device first if you need AirDrop.

Senzu Ledger is a fan-made companion and is not affiliated with Bandai Namco, Apple, or the Dokkan Battle game publisher.
