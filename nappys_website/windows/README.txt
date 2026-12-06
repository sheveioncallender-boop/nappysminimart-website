Nappy's Minimart | Spxcorp drawer setup
1. Finish the current transaction. Exit QZ Tray from the notification area.
2. Extract all files from this ZIP to a folder. Right-click Install-Nappys-Drawer.cmd and select Run as administrator. The installer checks the certificate fingerprint and installs it only inside QZ Tray.
3. Start QZ Tray from the Windows Start menu. Refresh Nappy's POS. Open Drawer setup, connect, select the Xprinter XP-58, and save the printer. When QZ identifies the site as Nappy's Minimart Drawer, check Remember this decision and click Allow. An anonymous/untrusted prompt means the server or till update is incomplete.
4. Press Open Drawer and check the physical drawer. If QZ asks for its first signed print approval, check the displayed identity, remember it, and allow.
5. Repeat on each till. To remove this trust later, exit QZ Tray, remove only the matching override.crt from its installation folder, remove the Nappys entry in QZ Site Manager, and restart QZ Tray.
