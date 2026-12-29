# Archer Router Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=matanmesika&repository=archer-router-card&category=plugin)
[![Release](https://img.shields.io/github/v/release/matanmesika/archer-router-card)](https://github.com/matanmesika/archer-router-card/releases/latest)

A Home Assistant dashboard card for a **TP-Link router** (the routers supported by the [TP-Link Router](https://github.com/AlexandrErohin/home-assistant-tplink-router) integration). It shows CPU and RAM rings, the internet line, the Wi-Fi networks with their switches, who is connected, the ports, and a Restart button.

Everything is found automatically: add the card and pick your router (or let it find the only one).

## Screenshots

| Overview | Wi-Fi |
| :---: | :---: |
| ![Overview tab](docs/router-overview.svg) | ![Wi-Fi tab](docs/router-wifi.svg) |

## Features

**Header:** the router's name, its firmware and uptime (tap either to open it), and an *Online* pill for the internet line. Tap the logo for the router's device page in Settings, and the picture for the router's admin page (set its address in the editor).

**Rings:** CPU and RAM, the same size side by side and coloured by load with your theme's colours, with the internet speed right now under them (↓ download under CPU, ↑ upload under RAM).

**Overview:** internet status, how long it has been connected, the public address, the IPv6 address when the router has IPv6 on, the speed now and the data since the last restart.

**Wi-Fi:** every network (Wi-Fi, IoT, Guest) per band, three to a row, each with its switch, and the multi-link (MLO) networks when the router has them. With the integration's Wi-Fi password sensors on, a **Passwords** row: the password stays hidden until you tap it; the pop-up shows the network, the password with a Copy button and a QR code to scan with a phone. The QR code is drawn in the card itself, so the password never leaves Home Assistant.

**Clients:** all clients (tap for a list of connected devices, grouped by network), then the count per network, VPN clients and DHCP reservations. When an Omada access point is plugged into the router, its clients are listed under it with their network and band, and each one can be told to reconnect.

**System:** the router's LAN address, the ports (tap for each port's link and speed), DHCP, access control, VPN servers, data updates, Restart (tap twice), **Schedules** and, last, the firmware.

**Schedules:** under System. Restart the router on the days and at the time you pick (no days means once, at the next time it comes round). Each schedule can be switched off and on, changed or deleted (tap the bin twice) from the list. Firmware update can be picked as soon as the TP-Link Router integration has a firmware update entity for the router; until then only Restart can be scheduled.

**Look:** colours, borders and radius come from your theme; everything you can tap glows on hover. Labels shrink a little rather than being cut off. The router and access point cards on one page take the same height so they line up. Set `--netcard-accent` in a theme or card-mod to change the accent.

## Installation

### HACS (recommended)

1. Open HACS, then the three-dot menu → **Custom repositories**.
2. Add `https://github.com/matanmesika/archer-router-card` with the type **Dashboard**.
3. Install **Archer Router Card** and reload the browser.

### Manual

Copy `dist/archer-router-card.js` to `/config/www/` and add `/local/archer-router-card.js` as a JavaScript module under **Settings → Dashboards → Resources**.

## Configuration

Add the card from the dashboard editor (search for *Archer Router Card*) or in YAML:

```yaml
type: custom:archer-router-card
device_id: 0123456789abcdef0123456789abcdef   # optional: the router; found automatically when there is one
url: http://192.168.0.1                       # optional: admin page opened from the picture
name: Router                                  # optional: the title (default: the router's model)
section: overview                             # optional: overview | wifi | clients | system
```

| Option | Default | What it does |
| --- | --- | --- |
| `device_id` | the router found | Which router to show. |
| `url` | none | The admin page the picture opens. |
| `name` | the model | The card's title. |
| `section` | `overview` | The tab shown first. |
| `schedule_tag` | `router` | The tag the card's schedules carry in the Scheduler, so it lists only its own. Give each card its own tag when you have more than one router. |
| `entities` | found automatically | Override one of the entities the card found, by its role (for example `wan_ip: sensor.my_wan_address`). |

## Requirements

- The [TP-Link Router](https://github.com/AlexandrErohin/home-assistant-tplink-router) integration.
- Optional: Home Assistant's **UPnP/IGD** integration for the internet status, speed and traffic.
- Optional: the integration's **Wi-Fi password sensors** (option "Read Wi-Fi network names and passwords"), for the Passwords row.
- Optional: the [TP-Link Omada Open API](https://github.com/bullitt186/ha-omada-open-api) integration, to see which clients are on an Omada access point.
- Optional: the [Scheduler](https://github.com/nielsfaber/scheduler-component) integration, for Schedules.

## Licence

MIT. TP-Link and Archer are trademarks of TP-Link, and this card is not made by or affiliated with TP-Link.
