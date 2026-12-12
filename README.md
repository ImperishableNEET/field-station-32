# Field Station 32

[Open the emulator in your browser](https://imperishableneet.github.io/field-station-32/) · [Download the offline emulator](https://github.com/ImperishableNEET/field-station-32/releases/latest)

![Field Station 32 BIOS boot screen in 4:3, showing IPL Monitor 1.04 and its memory and video readouts](screenshots/bios-boot.png)

Field Station 32 is the development kit for a fictional mid-1990s video game console that would have been sold as the **N32**. The N stands for nothing in particular. This repository contains the FS32 emulator and cartridge SDK. The emulator implements the monitor ROM, CPU, video registers, software rasterizer, relief plane, indexed display and battery-backed cartridge storage. The current SDK also offers grouped scenery rejection, surface tags and masked page restores, a perspective span stepper, a scanline loupe, and an indexed shade table. Its audio path supports sampled voices, voice modulation tables, stereo room returns and directional early reflections.

Open the emulator and choose a local `.fc32` cartridge. The projects below provide their launchers, downloads, or setup instructions.

- [Theseus Field Copy](https://github.com/ImperishableNEET/theseus-field-copy) · [Play online](https://imperishableneet.github.io/theseus-field-copy/) · [Cartridge](https://github.com/ImperishableNEET/theseus-field-copy/releases/latest/download/theseus.fc32)
- [Doom](https://github.com/ImperishableNEET/fs32-doom) · [Play online](https://imperishableneet.github.io/fs32-doom/) · [Cartridge](https://github.com/ImperishableNEET/fs32-doom/releases/latest/download/iwad.fc32)
- [Another World](https://github.com/ImperishableNEET/fs32-another-world) · [Motion study cartridge](https://github.com/ImperishableNEET/fs32-another-world/releases/latest/download/motion-study.fc32)
- [Research Unix V6](https://github.com/ImperishableNEET/fs32-unix) · [Play online](https://imperishableneet.github.io/field-station-32/unix-v6/) · [Offline player](https://github.com/ImperishableNEET/fs32-unix/releases/latest/download/FS32-Unix-V6.html) · [Cartridge](https://github.com/ImperishableNEET/fs32-unix/releases/latest/download/FS32-Unix-V6.fc32)
- [Bad Apple / Video Player](https://github.com/ImperishableNEET/fs32-bad-apple) · [1-bit calibration cartridge](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Calibration.fc32) · [More modes](https://github.com/ImperishableNEET/fs32-bad-apple#calibration-downloads)
- [Grand Prismatic Spring](https://github.com/ImperishableNEET/fs32-bad-apple#color-showcase--grand-prismatic-spring) · [Play online](https://imperishableneet.github.io/field-station-32/color-showcase/) · [Offline player](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Grand-Prismatic-Spring.html) · [Cartridge](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Grand-Prismatic-Spring.fc32)
- [Quake](https://github.com/ImperishableNEET/fs32-quake) · [Offline player](https://github.com/ImperishableNEET/fs32-quake/releases/latest/download/FS32-Quake.html) · [Windows shareware launcher](https://github.com/ImperishableNEET/fs32-quake/releases/latest/download/FS32-Quake-Shareware-Windows.zip)
- [OpenTTD](https://github.com/ImperishableNEET/fs32-openttd) · [Setup](https://github.com/ImperishableNEET/fs32-openttd#readme) · [Integration download](https://github.com/ImperishableNEET/fs32-openttd/releases/latest/download/FS32-OpenTTD-integration.zip)

Build the offline emulator with `python -B machine/build_portable.py Field-Station-32.html --launcher`. To run from source, serve this folder over HTTP and open `emulator.html`. Cartridge developers can start with the [machine reference](machine/MACHINE.md) and [contour register notes](machine/CONTOUR.md).

The original Field Station 32 emulator, monitor, and cartridge tools are distributed under the [MIT License](LICENSE). The bundled interpreter and parser retain their [upstream licenses](machine/vendor/). Theseus Field Copy is a separate project with [its own terms](https://github.com/ImperishableNEET/theseus-field-copy#credits-and-licensing).
