# Field Station 32

[Open the emulator in your browser](https://imperishableneet.github.io/field-station-32/) · [Download the offline emulator](https://github.com/ImperishableNEET/field-station-32/releases/latest)

![Field Station 32 BIOS boot screen in 4:3, showing IPL Monitor 1.04 and its memory and video readouts](screenshots/bios-boot.png)

Field Station 32 is a software emulator and cartridge SDK for a fictional dev kit. It implements the monitor ROM, CPU, video registers, software rasterizer, relief plane, indexed display and battery-backed cartridge storage. The current SDK also offers grouped scenery rejection, surface tags and masked page restores, a perspective span stepper, a scanline loupe, and an indexed shade table. Its audio path supports sampled voices, voice modulation tables, stereo room returns and directional early reflections.

Open the emulator and choose a local `.fc32` cartridge. The projects below provide their launchers, downloads, or setup instructions.

- [Theseus Field Copy](https://imperishableneet.github.io/theseus-field-copy/) · [Cartridge](https://github.com/ImperishableNEET/theseus-field-copy/releases/latest/download/theseus.fc32)
- [FS32 Doom](https://imperishableneet.github.io/fs32-doom/) · [Cartridge](https://github.com/ImperishableNEET/fs32-doom/releases/latest/download/iwad.fc32)
- [Quake](https://github.com/ImperishableNEET/fs32-quake)
- [Another World](https://github.com/ImperishableNEET/fs32-another-world)
- [OpenTTD](https://github.com/ImperishableNEET/fs32-openttd)
- [Research Unix V6](https://github.com/ImperishableNEET/fs32-unix)
- [Bad Apple / Video Player](https://github.com/ImperishableNEET/fs32-bad-apple)

Build the offline emulator with `python -B machine/build_portable.py Field-Station-32.html --launcher`. To run from source, serve this folder over HTTP and open `emulator.html`. Cartridge developers can start with the [machine reference](machine/MACHINE.md) and [contour register notes](machine/CONTOUR.md).

The original Field Station 32 emulator, monitor, and cartridge tools are distributed under the [MIT License](LICENSE). The bundled interpreter and parser retain their [upstream licenses](machine/vendor/). Theseus Field Copy is a separate project with [its own terms](https://github.com/ImperishableNEET/theseus-field-copy#credits-and-licensing).
