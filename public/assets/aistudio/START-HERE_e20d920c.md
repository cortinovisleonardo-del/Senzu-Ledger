# Dokkan Command Deck

## Updating from this VS Code workspace

This source is in the single-root workspace `C:\Users\LeonardoCortinovis\Desktop\SENZU`. Follow its root `AGENTS.md`. After every source change, run `C:\Users\LeonardoCortinovis\Desktop\SENZU\Rebuild-Senzu-Shareable.cmd`; it rebuilds the installer/repair/uninstall EXE at the workspace root and refreshes the copy in `C:\Users\LeonardoCortinovis\Documents\Senzu Shareables\Senzu-Command-Deck.exe`.

On Windows, double-click **Start-Dokkan-Hub.cmd** for the custom home screen. It brings together the box/team builder, phone mirrors, live screen analyzer, PC mouse control, screenshot capture, and setup help. The Senzu Ledger itself runs in a modern browser on Windows or Mac.

Open **Tune & customize** or **Customize** to choose the Senzu theme, font, chunky cursor skin, and iPhone pointer speed. The cursor skin also appears in the Ledger's top-right cursor menu. Restart the iPhone bridge after changing its cursor or speed. Android mirroring and mouse/keyboard control use the bundled scrcpy runtime.

Keep the files in this folder together. The Windows hub opens **Senzu Ledger** in your default browser and stores the box locally in that browser. Windows iPhone mirroring uses the local MirrorSim receiver; Android mirroring uses the bundled scrcpy build. If you prefer, open **index.html** directly.

To share the Mac edition from Windows, open **Share deck → Build Mac ZIP**. On the Mac, unzip **Senzu-Mac.zip** and double-click **Start-Senzu-Mac.command**. The Mac package is a browser app, not an iPhone app; see `MAC-README.md` for its mirror and control options.

## Senzu Ledger

Open index.html in a modern browser. Keep dokkan.css and dokkan.js beside it.

## Get your box into the app

1. In Senzu Ledger, choose **Import a box**.
2. For automatic ID matching, choose **Load card catalog** first. Then import a JSON or CSV list of card IDs, names, and titles.
3. For a live scan, start either phone mirror. In Senzu Ledger choose **Import a box → Share mirror window**, then select the MirrorSim or Senzu Android Mirror window in the browser prompt. Click **Capture & Scan Now** only when the screen is ready. Compare the preview and card art with each scouter match, then confirm only correct results.
4. Screenshot OCR and live OCR can read visible text only. The regular icon-only box grid does not show names clearly enough to identify each card by text; the community [DokkanBattleLibrary project](https://github.com/kvmcd123/DokkanBattleLibrary) documents a separate screenshot-to-JSON visual-matching workflow.

You can also add individual characters by name or create a manual card record. Character records can include their kit, links, categories, stats, and artwork; use a full record import when available.

## What is included

- A local character box with search, filters, sorting, grid/list modes, per-card levels, SA targets, copies, Hidden Potential percentage and nodes, link level, EZA state, skill orbs, max stats, notes, and full kit fields.
- A six-slot team builder, friend-leader slot, leader/category readout, shared link/category summary, saved teams, and shareable team links.
- A training queue for remaining levels and SA levels, per-card farmable-SA search links, an editable material checklist, and links to item, event, and progression references.
- JSON backup/restore and CSV export. The app stores your box locally in the current browser; export a backup before clearing browser data or switching devices.
- A live screen analyzer that reads shared iPhone or Android mirror frames locally and suggests visible characters and level/SA values for review.

## Share the app

Use **Share deck** in the Command Deck to create the standalone EXE, open its folder, launch WhatsApp Web, or copy its path. Send the EXE over WhatsApp or copy it to USB; recipients double-click it and it unpacks itself. The package does not include your personal roster; export a JSON backup separately if you want to share it.

### AirDrop the Mac edition from a Windows PC

Windows cannot AirDrop directly. In **Share deck**, build **Senzu-Mac.zip**, then choose **AirDrop Mac ZIP via iPhone**. Scan the QR code with the iPhone, download the ZIP, then in Files → Downloads touch and hold it, choose **Share → AirDrop**, and select the Mac. The temporary local link serves only the ZIP and expires after 10 minutes. The Windows `.exe` is for Windows PCs and does not run on Mac or iPhone.

## Card catalog and scope

Add Character search queries the complete public DOKKAN.FYI character index through Senzu's local catalog service. The service is started automatically when you open the Ledger from Senzu Command Deck. It uses DOKKAN.FYI's documented public search page to find matching card IDs, then reads each card's public Markdown page for the preview and kit data. Matching Markdown is cached on this PC. The Ledger keeps its existing browser origin and saved roster.

The optional **Load / refresh offline catalog** button still imports the community [DokkanAPI GraphQL project](https://github.com/MNprojects/DokkanAPI), a separate convenience feed limited to UR/LR cards and not guaranteed to stay current. The optional Senzu + extension only adds page actions and image references; Ledger search does not depend on it.

This is a fan-made companion and is not affiliated with Bandai Namco. It does not log into the game or access account credentials. The optional catalog query contacts the community API; browser OCR downloads its OCR library and English model from a CDN when first used. Screen sharing requires selecting a window or display each time; the image frames stay on your PC.
