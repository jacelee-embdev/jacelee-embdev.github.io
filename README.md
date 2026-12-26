[简体中文](README_zh.md) | **English**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

# Jace Lee · Embedded Systems Notes

[Visit the blog](https://jacelee-embdev.github.io/en/) · [Articles](https://jacelee-embdev.github.io/en/articles/) · [Labs](https://jacelee-embdev.github.io/en/labs/) · [Projects](https://jacelee-embdev.github.io/en/projects/) · [About me](https://jacelee-embdev.github.io/en/about/)

I'm Jace Lee, and I focus on embedded software development. This repository hosts my personal engineering blog. It brings together my notes on STM32 microcontrollers, FreeRTOS, and embedded software architecture, along with experiments I've run on development boards and projects I've worked on.

![Jace Lee’s blog homepage with links to articles, labs, and projects](images/readme/home.png)

My introduction to embedded systems was a line-following robot. I wrote a few lines of C, and the little robot in front of me followed the track. I was thrilled, but I also wanted to know how the sensors recognized the line. What happened between reading a signal and changing the speed of each wheel?

Those questions led me to chip manuals, timing diagrams, and driver source code. They also got me into the habit of taking notes. Sometimes a fix takes just one line of code. What I want to remember is how a strange log entry, a waveform, or a register value led me to that particular line.

## Learning path

The blog currently contains **462 articles, 221 labs, and 4 projects**. The articles and labs follow four stages of learning. Each lab count in the table links to the corresponding GitHub repository.

| Stage | Main topics | Articles | Labs |
| --- | --- | ---: | ---: |
| STM32 basics and peripherals | GPIO, interrupts, timers, serial communication, and sensors | 19 | [86](https://github.com/jacelee-embdev/my-mcu-stage1-labs-archive) |
| FreeRTOS principles and practice | Task scheduling, queues, shared resources, and memory management | 16 | [36](https://github.com/jacelee-embdev/my-freertos-learning-labs) |
| Embedded software architecture and debugging | Project structure, fault diagnosis, communication protocols, and firmware updates | 357 | [67](https://github.com/jacelee-embdev/my-mcu-stage2-labs-archive) |
| Dual-core STM32H7 and advanced peripherals | Dual-core startup, shared memory, caches, and graphical interfaces | 70 | [32](https://github.com/jacelee-embdev/my-mcu-stage3-labs-archive) |

If you're new to microcontrollers, follow the timeline from setting up your tools to writing peripheral drivers. Try the labs as you read. For a specific problem, browse by topic. The serial communication notes, for example, cover [sending and receiving data](https://jacelee-embdev.github.io/en/articles/usart-communication/), [receiving variable-length frames](https://jacelee-embdev.github.io/en/articles/uart-frame-boundary/), and [implementing a ring buffer](https://jacelee-embdev.github.io/en/articles/ring-buffer/).

The articles explain the principles, design trade-offs, and debugging process. Each lab entry describes what to do and what to expect. Select its title to open the source code. The homepage also features [10 articles](https://jacelee-embdev.github.io/en/#featured) and [8 labs](https://jacelee-embdev.github.io/en/#featured-labs). The featured labs come from another repository and are excluded from the 221 labs above.

On a computer, press `Ctrl + K` or `⌘ + K` to search articles, labs, and projects together. To compare notes, expand several articles in the list. The table of contents on the left follows the article you are reading. When you finish a stage, select its heading at the top of the screen to collapse the group.

<p align="center">
  <a href="images/readme/ring-buffer-desktop.png"><img src="images/readme/ring-buffer-desktop.png" width="76%" alt="Desktop view of the ring buffer article with a table of contents, a diagram of the read and write pointers, and C code"></a>
  <a href="images/readme/ring-buffer-mobile.png"><img src="images/readme/ring-buffer-mobile.png" width="22%" alt="Mobile view of the same diagram and code with the stage heading pinned at the top"></a>
  <br>
  <sub>Reading the ring buffer article on desktop and mobile</sub>
</p>

## About this repository

I use Hexo and the Stellar theme to generate the static site and publish it through GitHub Pages. This repository contains the [article pages](articles/), [project illustrations](images/projects/), [article attachments](media/articles/), and [search index](search.json). The [English site](https://jacelee-embdev.github.io/en/) provides English navigation, titles, summaries, and an author profile. The full technical write-ups for articles and projects are in Chinese.

If your results differ from mine, please [open an issue](https://github.com/jacelee-embdev/jacelee-embdev.github.io/issues) with the article link, your board model, steps to reproduce the behavior, and relevant logs. I'd also love to hear about your projects. You can reach me through the [About me page](https://jacelee-embdev.github.io/en/about/#contact).

<details>
<summary>Original lab notes · STM32H757XIH6 CM7 Bootloader (Markdown)</summary>

[Read the formatted lab guide with its diagrams and source files](https://github.com/jacelee-embdev/my-mcu-stage3-labs-archive/tree/main/031_CM7_Bootloader_Jump_to_APP). The relative paths below refer to that lab directory.

````markdown
# STM32H757XIH6 CM7 Bootloader Jump to the APP

After reset, CM7 runs the Bootloader, checks the application vectors in internal Flash, and branches to the CM7 APP reset handler. CM4 starts its own APP and enters STOP mode until the CM7 APP wakes it. A single USART1 terminal shows the vector check, application startup, and periodic messages from both cores.

## Build the three images

Add GNU Make and the Arm GNU Toolchain (`arm-none-eabi-gcc`, `arm-none-eabi-objcopy`, and `arm-none-eabi-size`) to `PATH`. Run both commands from this lab directory.

```sh
make -C 01_Bootloader/Makefile
make -C 02_APP/Makefile
```

The first command builds only the [CM7 Bootloader](01_Bootloader/README.md). The second builds the [CM4 and CM7 applications](02_APP/README.md). Each build directory contains `.elf`, `.hex`, and `.bin` files. **Both CM7 images have the same base name, `STM32H757XIH6_CM7`. Check the directory before selecting a file.**

| Image | Output path without extension | Flash start | Allocated space |
|---|---|---|---:|
| CM7 Bootloader | `01_Bootloader/Makefile/CM7/build/STM32H757XIH6_CM7` | `0x08000000` | 128 KiB |
| CM7 APP | `02_APP/Makefile/CM7/build/STM32H757XIH6_CM7` | `0x08020000` | 896 KiB |
| CM4 APP | `02_APP/Makefile/CM4/build/STM32H757XIH6_CM4` | `0x08100000` | 1024 KiB |

In VS Code, open `01_Bootloader` and `02_APP` separately and run `Build All` in each. The default task at this level compiles the active file with the host GCC.

## Memory Map

The CM7 Bootloader and CM7 APP share Bank 1. The CM4 APP occupies Bank 2.

![STM32H757XIH6 memory map for the Bootloader and both applications](存储分布图.png)

[View full-size image](存储分布图.png) · [Download draw.io source](存储分布图.drawio)

## Program the board and check USART1

1. Enable dual-core boot with CM7 starting at `0x08000000` and CM4 at `0x08100000`. Program all three images over SWD. A `.hex` file carries its own addresses. For a `.bin` file, enter the address from the table. When programming separately, erase only the target region to preserve the images already written. Use only the CM4 image from `02_APP`.
2. Connect PA9 (USART1 TX) to RX on a 3.3 V USB-to-serial adapter and connect the grounds. PA10 can stay disconnected for logging. Set the terminal to 115200 baud, 8 data bits, no parity, 1 stop bit, and no flow control.
3. Open the terminal, reset the entire board, and let both cores run. With logging enabled, expect the first three lines below, followed by periodic messages from both cores. The last two lines can appear in either order.

```text
[Bootloader] Checking CM7 APP...
[Bootloader] Vectors OK. Jumping to CM7 APP...
[CM7] APP started.
[CM7] System Running...
[CM4] System Running...
```

CM7 waits 5 seconds after each periodic message and CM4 waits 10 seconds. Watch for at least 20 seconds to confirm that both prefixes recur.

## Locate a startup problem

- **`Invalid CM7 APP. Waiting for reset.`** means the [jump routine](01_Bootloader/CM7/Bootloader/bootloader.c) rejected the initial stack pointer or reset vector. Inspect the first two words at `0x08020000` and verify that the image is the CM7 APP. Reset after correcting the image. The Bootloader does not retry automatically.
- **If output stops at `Vectors OK.`**, only the entry checks have passed. They do not cover the entire image. Verify the CM7 APP contents, vector table offset, and CM4 boot state. Breakpoints at the CM7 APP’s `Reset_Handler` and `main` help distinguish a failed jump from a synchronization problem.
- **`[CM7] APP started.`** confirms that the CM7 APP has reinitialized USART1. Both cores then use HSEM 1 to serialize their messages. If only CM7 keeps printing, check which CM4 image was programmed and whether CM4 is running.

````

</details>

## License

This project is licensed under the **MIT License**. Copyright (c) 2026 JesMicro. See the [LICENSE](LICENSE) file in the project root for the full license text. Third-party components are subject to their respective licenses.
