# Field Station 32

[Open the emulator in your browser](https://imperishableneet.github.io/field-station-32/) · [Download the offline emulator](https://github.com/ImperishableNEET/field-station-32/releases/latest)

![Field Station 32 BIOS boot screen in 4:3, showing IPL Monitor 1.04 and its memory and video readouts](screenshots/bios-boot.png)

<table>
<tr>
<td align="center"><a href="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/theseus.png"><img src="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/theseus.png" width="240" alt="The surveyor at the aqueduct"></a><br><strong>Theseus Field Copy</strong></td>
<td align="center"><a href="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/freedoom-runoff.png"><img src="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/freedoom-runoff.png" width="240" alt="Blood spatter and runoff on the walls and floor"></a><br><strong>Doom running Freedoom</strong></td>
<td align="center"><a href="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/another-world-motion-study.png"><img src="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/another-world-motion-study.png" width="240" alt="Polygon sail and masts"></a><br><strong>Another World motion study</strong></td>
</tr>
<tr>
<td align="center"><a href="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/bad-apple.png"><img src="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/bad-apple.png" width="240" alt="Monochrome silhouette on the guest player"></a><br><strong>Bad Apple!!</strong></td>
<td align="center"><a href="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/unix-v6.png"><img src="https://raw.githubusercontent.com/ImperishableNEET/field-station-32/8b667b1ed795688089f62ce7b6e7f3e40405f34a/gallery/unix-v6.png" width="240" alt="The fsfetch command drawing the dev kit"></a><br><strong>Research Unix V6</strong></td>
<td align="center"><a href="screenshots/openttd-rail-construction.png"><img src="screenshots/openttd-rail-construction.png" width="240" alt="Rail construction beside a wooded lake in OpenTTD"></a><br><strong>OpenTTD</strong></td>
</tr>
</table>

Field Station 32 is the development kit for a fictional mid-1990s video game console that would have been sold as the **N32**. The N stands for nothing in particular. This repository contains the FS32 emulator and cartridge SDK. The emulator implements the monitor ROM, CPU, video registers, software rasterizer, relief plane, indexed display and battery-backed cartridge storage. The current SDK also offers grouped scenery rejection, surface tags and masked page restores, a perspective span stepper, a scanline loupe, and an indexed shade table. Its audio path supports sampled voices, voice modulation tables, stereo room returns and directional early reflections.

In the N32's fictional history, there was supposed to be a premium "Ultra" 64-bit console for rich kids, and the N32 for poor kids. After the N32 was cancelled, the "Ultra" branding was dropped. Having seen a competitor make similar mistakes, our company who shall not be named got cold feet, pivoted away from a two-tier console model and escalated the bit wars.

Tool disks from Torment Nexus, LLC identify the studio as the second-party developer of the planned flagship, codenamed [Theseus](https://github.com/ImperishableNEET/theseus-field-copy). After the cancellation, the studio kept its early Field Station 32 kits. In 1995 it used EVERYBIT on its in-house Unix and DOS tool disks to write launch cartridges for the [Absolute 64](https://github.com/ImperishableNEET/absolute-64), an eight-byte tabletop arcade machine that shipped for the 1996 holidays. The studio's Theseus assets were later acquired by the platform holder after a legal dispute and reportedly retooled piecemeal for later projects. The field copies on its engineers' Field Station kits are the only known survivors.

Open the emulator and choose a local `.fc32` cartridge. The projects below provide their launchers, downloads, or setup instructions.

- [Theseus Field Copy](https://github.com/ImperishableNEET/theseus-field-copy) · [Play online](https://imperishableneet.github.io/theseus-field-copy/) · [Cartridge](https://github.com/ImperishableNEET/theseus-field-copy/releases/latest/download/theseus.fc32)
- [Doom](https://github.com/ImperishableNEET/fs32-doom) · [Play online](https://imperishableneet.github.io/fs32-doom/) · [Cartridge](https://github.com/ImperishableNEET/fs32-doom/releases/latest/download/iwad.fc32)
- [Another World](https://github.com/ImperishableNEET/fs32-another-world) · [Motion study cartridge](https://github.com/ImperishableNEET/fs32-another-world/releases/latest/download/motion-study.fc32)
- [Research Unix V6](https://github.com/ImperishableNEET/fs32-unix) · [Play online](https://imperishableneet.github.io/field-station-32/unix-v6/) · [Offline player](https://github.com/ImperishableNEET/fs32-unix/releases/latest/download/FS32-Unix-V6.html) · [Cartridge](https://github.com/ImperishableNEET/fs32-unix/releases/latest/download/FS32-Unix-V6.fc32)
- [FreeDOS](https://github.com/ImperishableNEET/fs32-dos) · [Offline player](https://github.com/ImperishableNEET/fs32-dos/releases/latest/download/FS32-FreeDOS.html) · [Cartridge](https://github.com/ImperishableNEET/fs32-dos/releases/latest/download/FS32-FreeDOS.fc32)
- [Bad Apple!! / Video Player](https://github.com/ImperishableNEET/fs32-bad-apple) · [1-bit calibration cartridge](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Calibration.fc32) · [More modes](https://github.com/ImperishableNEET/fs32-bad-apple#calibration-downloads)
- [Grand Prismatic Spring](https://github.com/ImperishableNEET/fs32-bad-apple#color-showcase--grand-prismatic-spring) · [Play online](https://imperishableneet.github.io/field-station-32/color-showcase/) · [Offline player](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Grand-Prismatic-Spring.html) · [Cartridge](https://github.com/ImperishableNEET/fs32-bad-apple/releases/latest/download/FS32-Grand-Prismatic-Spring.fc32)
- [Quake](https://github.com/ImperishableNEET/fs32-quake) · [Offline player](https://github.com/ImperishableNEET/fs32-quake/releases/latest/download/FS32-Quake.html) · [Windows shareware launcher](https://github.com/ImperishableNEET/fs32-quake/releases/latest/download/FS32-Quake-Shareware-Windows.zip)
- [Descent](https://github.com/ImperishableNEET/fs32-descent) · [Setup](https://github.com/ImperishableNEET/fs32-descent#setup) · [Source download](https://github.com/ImperishableNEET/fs32-descent/releases/latest/download/FS32-Descent-source.zip)
- [OpenTTD](https://github.com/ImperishableNEET/fs32-openttd) · [Setup](https://github.com/ImperishableNEET/fs32-openttd#readme) · [Integration download](https://github.com/ImperishableNEET/fs32-openttd/releases/latest/download/FS32-OpenTTD-integration.zip)

## What runs where

The **guest CPU** executes four-byte FS32 instructions from cartridge ROM. The **host** is the browser running the emulator and cartridge SDK. FS32 display and audio devices can be driven by either guest firmware or host code, so a `.fc32` file may contain both.

| Project | Guest CPU | Host and FS32 devices |
| --- | --- | --- |
| Theseus Field Copy | Cartridge firmware and movement and random-number kernels | Game logic runs through the browser SDK. FS32 supplies the software graphics and audio devices. |
| Doom | Cartridge firmware starts the SDK | The Doom engine runs in host WebAssembly and drives FS32 indexed scanout. |
| Quake | — | WinQuake runs in host WebAssembly and streams its indexed framebuffer and palette to the FS32 display. |
| Descent | — | d1wasm runs in host WebAssembly and feeds Descent's VGA indices and palette into the FS32 display. The browser supplies audio. |
| Another World | Cartridge firmware starts the SDK | The host interprets the game bytecode and drives FS32 spans, palettes, and page copies. |
| Research Unix V6 | A PDP-11 interpreter executes original Unix machine code, including the kernel and shell | The browser handles terminal input and output and transports RK05 disk words. |
| FreeDOS | An 8086 interpreter runs FreeDOS, FreeCOM, and the bundled EVERYBIT emulator on the FieldCPU. | The browser handles keyboard input, text display, the real-time clock, and FAT12 floppy transfers. |
| Bad Apple!!, 1-bit | Firmware decodes changed-span packets and writes the span registers | The browser transfers packets to RAM and supplies the audio clock. FS32 scanout presents the picture. |
| Grand Prismatic Spring | Cartridge firmware starts the SDK | The browser decompresses indexed frames into the FS32 scanout. |
| OpenTTD | — | The host web build runs the simulation and draws the UI. The FS32 viewport effect reduces the map to RGB555 at 320 × 240. |

## Guest instruction budget

The official limit is **100,000 instructions per 60 Hz vertical blank**, or up to six million guest instruction dispatches per second. These are dispatch counts. Host-side SDK work, audio mixing, and device emulation take separate time. [Machine reference](machine/MACHINE.md)

The full 30 fps Bad Apple!! guest benchmark decoded **6,573 animation frames plus the credit frame**. It peaked at **31,465 instructions in one blank**, about 31.5% of the limit, and averaged **6,428 instructions per picture**. The test steps each packet through the actual FS32 CPU emulator and compares all resulting pixels with a reference. [Guest benchmark source](https://github.com/ImperishableNEET/fs32-bad-apple/blob/main/test_guest.cjs)

## Your first cartridge

Build the public 1-bit calibration pattern from an empty working directory. It generates its own frames. You need Git, Python 3 with NumPy and Pillow, and a desktop browser. The relative clone paths are the layout the encoder expects.

```sh
git clone https://github.com/ImperishableNEET/field-station-32.git public-build/field-station-32
git clone https://github.com/ImperishableNEET/fs32-bad-apple.git
python -m pip install numpy Pillow
python -B public-build/field-station-32/machine/build_portable.py Field-Station-32.html --launcher
python -B fs32-bad-apple/build.py --guest --calibration --out Calibration
```

Open **Field-Station-32.html**, select **Calibration.fc32**, and click **Play**. A white target moves across the display. **Calibration.html** is the same cartridge mounted in a self-contained player.

If you have Node.js, run the guest check from the same directory.

```sh
node fs32-bad-apple/test_guest.cjs Calibration.fc32
```

To run from source, serve this folder over HTTP and open `emulator.html`. Cartridge developers can start with the [machine reference](machine/MACHINE.md) and [contour register notes](machine/CONTOUR.md).

The original Field Station 32 emulator, monitor, and cartridge tools are distributed under the [MIT License](LICENSE). The bundled interpreter and parser retain their [upstream licenses](machine/vendor/). Theseus Field Copy is a separate project with [its own terms](https://github.com/ImperishableNEET/theseus-field-copy#credits-and-licensing).


## Related projects

[Ultra Nintendo](https://imperishableneet.github.io/player-two-start-ultra-nintendo/) · [SNES-CD](https://imperishableneet.github.io/player-two-start-snes-cd/) · [Theseus Field Copy](https://imperishableneet.github.io/theseus-field-copy/)
