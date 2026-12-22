# Kit 4, Step 3: Application (desktop app)

The decisions list seven software groups for Kit 4. The implementation path and release order will be discussed with the owner later (D-021).

## 1. Programming languages (D-021)

- [ ] Arduino C++ is the main language.
- [ ] HTML, CSS and JavaScript for web pages, through a code view in the web creator, using CodeMirror 6 (D-014 stack 4).

## 2. The seven Kit 4 software groups (D-021)

1. **Advanced web creator**
   - [ ] An editable HTML, CSS and JS code view. This is the web creator's exported output (D-014 stack 8).
   - [ ] Starter templates: dashboard, remote control, smart home panel.
   - [ ] A camera view widget.
2. **Screen designer**
   - [ ] Drag-and-drop layouts for the hub's round screen and the 2.8″ touch screen. It generates the code.
   - [ ] It runs on the same editor as the web creator and exports LVGL code (D-014 stack 8).
3. **Network tools**
   - [ ] A device finder, using mDNS from the desktop app with bonjour-service (D-014 stack 1, D-025).
   - [ ] A live MQTT message viewer.
   - [ ] An ESP-NOW pairing helper.
   - [ ] The laptop MQTT broker ships inside the app, using Aedes (D-014, D-021, D-025).
4. **Data tools**
   - [ ] A logging wizard: the learner chooses what to record and how often, with no code.
   - [ ] A built-in chart viewer.
   - [ ] A "download as spreadsheet" button that saves readings as CSV, using Papa Parse; charts use uPlot (D-025). The file opens in Excel, Google Sheets or LibreOffice.
5. **Security tools**
   - [ ] Change the hub password.
   - [ ] Wipe all data.
6. **Over-the-air upload**
   - [ ] Upload over the air from inside the platform.
7. **Simulator**
   - [ ] Virtual Kit 4 parts: weather, soil and air sliders, a virtual RFID card, and a clicking relay.
   - [ ] Several virtual hubs that exchange ESP-NOW and MQTT messages, so projects 4 and 5 work with one real hub. This is our own simulated network (D-014 stack 7).

## 3. No server (D-021)

- [ ] The platform supports no cloud or online data storage.
- [ ] Still allowed:
  - the local MQTT broker (a hub, or a laptop on the same network);
  - reading public data from web APIs.
