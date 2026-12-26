**简体中文** | [English](README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

# Jace Lee · 嵌入式开发笔记

[访问博客](https://jacelee-embdev.github.io/) · [文章](https://jacelee-embdev.github.io/articles/) · [实验](https://jacelee-embdev.github.io/labs/) · [项目](https://jacelee-embdev.github.io/projects/) · [关于我](https://jacelee-embdev.github.io/about/)

我是 Jace Lee，主攻嵌入式软件开发。这个仓库用于发布我的个人技术博客，收录了我学习 STM32、FreeRTOS 和嵌入式软件架构时写下的笔记、在开发板上完成的实验，以及参与项目开发的经历。

![博客首页，展示文章、实验和项目入口](images/readme/home.png)

我第一次接触嵌入式，是从一辆循迹小车开始的。写下几行 C 代码，眼前的小车就沿着轨迹跑了起来。高兴之余，我开始好奇，传感器是怎样识别路线的？从读到一个信号，到左右车轮改变转速，中间究竟发生了什么？

带着这些问题，我开始读芯片手册、画时序图、翻驱动源码，也逐渐养成了写笔记的习惯。有时修好一个故障只需改一行代码。我想记下的，是自己怎样从一条异常日志、一段波形或一个寄存器的值，一步步找到了这一行。

## 学习路线

博客目前收录 **462 篇文章、221 个实验和 4 个项目**。文章和实验按四个学习阶段整理，点击表中的实验数量即可打开对应的 GitHub 源码仓库。

| 学习阶段 | 主要内容 | 文章 | 实验 |
| --- | --- | ---: | ---: |
| STM32 入门与外设基础 | GPIO、中断、定时器、串口和传感器 | 19 | [86](https://github.com/jacelee-embdev/my-mcu-stage1-labs-archive) |
| FreeRTOS 原理与应用 | 任务调度、队列、资源共享和内存管理 | 16 | [36](https://github.com/jacelee-embdev/my-freertos-learning-labs) |
| 嵌入式软件架构与调试 | 工程组织、故障诊断、通信协议和固件升级 | 357 | [67](https://github.com/jacelee-embdev/my-mcu-stage2-labs-archive) |
| STM32H7 双核与高级外设 | 双核启动、共享内存、缓存和图形界面 | 70 | [32](https://github.com/jacelee-embdev/my-mcu-stage3-labs-archive) |

刚接触单片机，可以按时间线从环境搭建和外设驱动开始，边读边做。如果手头已有具体问题，按话题查找会更快。例如，关于串口通信，既有[收发数据的基础知识](https://jacelee-embdev.github.io/articles/usart-communication/)，也有[不定长接收](https://jacelee-embdev.github.io/articles/uart-frame-boundary/)和[环形缓冲区](https://jacelee-embdev.github.io/articles/ring-buffer/)的实现。

文章里写原理、设计取舍和调试过程，实验页介绍操作步骤和预期现象。点击实验标题可以直接查看工程源码。首页另有 [10 篇精选文章](https://jacelee-embdev.github.io/#featured)和 [8 个精选实验](https://jacelee-embdev.github.io/#featured-labs)，后者来自独立仓库，未计入上表。

在电脑上按 `Ctrl + K` 或 `⌘ + K`，可以同时搜索文章、实验和项目。需要对照几篇笔记时，直接在列表里展开全文即可。左侧目录会跟随正在阅读的文章切换。读完一个阶段，点击屏幕上方的阶段标题就能收起整组内容。

<p align="center">
  <a href="images/readme/ring-buffer-desktop.png"><img src="images/readme/ring-buffer-desktop.png" width="76%" alt="电脑版《环形缓冲区》，左侧为目录，右侧为读写指针示意图和 C 代码"></a>
  <a href="images/readme/ring-buffer-mobile.png"><img src="images/readme/ring-buffer-mobile.png" width="22%" alt="手机版《环形缓冲区》，示意图和代码适配窄屏，阶段标题固定在顶部"></a>
  <br>
  <sub>在电脑和手机上阅读《环形缓冲区》</sub>
</p>

## 关于仓库

博客使用 Hexo 和 Stellar 生成静态页面，通过 GitHub Pages 发布。仓库中可以查看[文章页面](articles/)、[项目配图](images/projects/)、[文章附件](media/articles/)和[搜索索引](search.json)。[英文版](https://jacelee-embdev.github.io/en/)提供英文导航、标题、摘要和个人介绍，文章与项目的技术正文保留中文。

如果你在开发板上测到了不同的结果，欢迎[提交 Issue](https://github.com/jacelee-embdev/jacelee-embdev.github.io/issues)，附上文章链接、开发板型号、复现步骤和相关日志。也欢迎通过[关于我](https://jacelee-embdev.github.io/about/#contact)里的联系方式，和我聊聊你的项目。


## 许可证

本项目采用 **MIT License** 开源许可证。Copyright (c) 2026 JesMicro。完整条款请参阅根目录的 [LICENSE](LICENSE) 文件。第三方组件遵循各自的许可证。
