# 嵌入式代码规范_c

## 1. 标识符命名规范

标识符按类别命名，并借鉴匈牙利命名法，用必要的前缀说明变量的作用域、类型特征或用途。大小写、前后缀和单词怎么分隔，分别按下面的约定来。

### 1.1 宏标识符

宏名全大写，单词用下划线隔开，尽量带模块名；有单位的值带上 `_MS`、`_BYTES` 等单位。宏定义结尾不额外加分号。

**放在哪里：** 只在当前 `.c` 使用的放 `.c`；共用的放所属模块 `.h` 或配置头文件。同一个含义只定义一处，使用方包含对应头文件就能用，不用自己再定义一遍。

#### 1.1.1 普通宏

数值和表达式整体加括号。无符号整数带大写 `U`，放在括号里面；负值和浮点数不加 `U`。空宏和字符串不用再套括号。

```c
#define LED_ON_TIME_MS    (30U)                               /* On time.     */
#define LED_OFF_TIME_MS   (70U)                               /* Off time.    */
#define LED_CYCLE_TIME_MS (LED_ON_TIME_MS + LED_OFF_TIME_MS)  /* Cycle time.  */
#define LED_ERROR_RESULT  (-1)                                /* Error.       */
#define LED_USE_HANDLER                                       /* Handler.     */
#define LED_TASK_NAME     "led_task"                          /* Task name.   */
```

空宏配 `#ifdef`，数值开关配 `#if`；值为 `(0U)` 时，`#ifdef` 仍然成立。允许外部覆盖的默认配置，用 `#ifndef` 包起来。

```c
#ifndef LED_HANDLER_ENABLE
#define LED_HANDLER_ENABLE (1U)     /* Enable the LED handler.                */
#endif  /* LED_HANDLER_ENABLE */

#if LED_HANDLER_ENABLE
#define LED_TASK_STACK_BYTES (512U)  /* Task stack size in bytes.             */
#endif  /* LED_HANDLER_ENABLE */
```

#### 1.1.2 函数式宏

宏名和左括号紧挨着，参数用小写加下划线。运算型宏里，每次使用参数都套上括号，整个结果也加括号。

```c
#define LED_MAX(first_value, second_value)                                     \
    (((first_value) > (second_value)) ? (first_value) : (second_value))
```

参数可能被重复求值。像 `LED_MAX` 这样的宏，别传 `i++`、赋值表达式或会改状态的函数调用；先算好，再传进去。

多条语句用 `do { ... } while (0)` 包起来，调用时加分号。下面这个清零宏要传可写的变量。

```c
#define LED_RESET_TIMING(cycle_ms, blink_count)                                \
    do                                                                         \
    {                                                                          \
        (cycle_ms) = 0U;                                                       \
        (blink_count) = 0U;                                                    \
    } while (0)
```

在函数里调用时，先准备好变量：

```c
    uint32_t cycle_time_ms = 20U;
    uint32_t blink_times   =  3U;

    LED_RESET_TIMING(cycle_time_ms, blink_times);
```

长宏用 `\` 续行，后面不留空格或注释。需要明确参数类型、判空、返回错误码，或者逻辑已经比较复杂时，就用函数或 `static inline`，别让宏包办太多事。

#### 1.1.3 头文件保护宏

全大写加下划线，前后各加 `__`；文件名里的点换成下划线。名字要能区分不同头文件，同名文件再补模块或目录信息。

```c
#ifndef __BSP_LED_DRIVER_H__
#define __BSP_LED_DRIVER_H__

#include <stdint.h>                /* C standard library                      */

/* Public macros, types and function declarations. */

#endif  /* __BSP_LED_DRIVER_H__ */
```

保护宏放在文件头说明之后，包住头文件的实际内容。结尾注释紧凑写，不参与第 80 列右对齐。

补充：`__` 开头属于 C 实现保留命名，这里按本工程约定保留。

### 1.2 类型与枚举

结构体、联合体和枚举的标签用小写加下划线，按需加前缀；`typedef` 类型别名统一以 `_t` 结尾。下面的类型示例用到 `uint32_t`、`uint8_t`，所在头文件要包含 `<stdint.h>`。

#### 1.2.1 结构体与联合体

```c
typedef struct led_config
{
    uint32_t cycle_time_ms;  /* Cycle duration in ms.                         */
    uint32_t   blink_times;  /* Number of blinks.                             */
} led_config_t;  /* LED configuration */

typedef union led_value
{
    uint32_t       raw;  /* Raw 32-bit value.                                 */
    uint8_t  bytes[4U];  /* Four bytes of shared storage.                     */
} led_value_t;  /* Shared storage */
```

#### 1.2.2 枚举

花括号里的枚举项，全大写加下划线，按业务需要赋值，正负都可以。用 `enum` 或类型别名声明的变量，按普通变量命名。

下面是头文件中的声明；共享变量的定义放在所属 `.c`，具体见 2.2。

```c
typedef enum led_state
{
    LED_STATE_UNKNOWN = -1,  /* State not specified.                          */
    LED_STATE_OFF     =  0,  /* LED is off.                                   */
    LED_STATE_ON      =  1,  /* LED is on.                                    */
} led_state_t;  /* LED state */

extern enum led_state g_current_state;
extern led_state_t g_target_state;
```

#### 1.2.3 函数指针类型

以 `pf_` 开头，后面用小写加下划线；作为类型别名，同样以 `_t` 结尾。

```c
typedef void (*pf_led_notify_t) (uint32_t event_id);  /* LED event callback */
```

### 1.3 变量与参数

变量名用小写加下划线。普通指针加 `p_`，函数指针加 `pf_`；作用域前缀放在最前面，按下面组合。

| 位置 | 普通变量 | 普通指针 | 函数指针 |
|---|---|---|---|
| 非静态全局 | `g_led_count` | `g_p_config` | `g_pf_notify` |
| 静态全局 | `sg_led_count` | `sg_p_config` | `sg_pf_notify` |
| 普通局部 | `led_count` | `p_config` | `pf_notify` |
| 静态局部 | `s_led_count` | `s_p_config` | `s_pf_notify` |

数组、结构体对象、联合体对象和枚举变量沿用这套规则，不用再加类型专用前缀。

函数参数、结构体成员和联合体成员，按实际种类命名，不加全局或静态前缀。比如下面的参数分别是枚举变量、普通指针和函数指针，类型见 1.2。

```c
/**
 * @brief Set the LED state.
 */
void LED_SetState(led_state_t state);

/**
 * @brief Set the LED configuration.
 */
void LED_SetConfig(const led_config_t * const p_config);

/**
 * @brief Register an LED event callback; NULL removes the callback.
 */
void LED_SetCallback(pf_led_notify_t pf_notify);
```

### 1.4 函数标识符

统一用 **「模块前缀 + 下划线 + 大驼峰功能名称」**。

1. **模块前缀：** 芯片型号、专业缩写保留惯用大小写，如 `AHT21`、`AT24Cxx`、`W25Qxx`、`IIC`；普通英文模块用大驼峰，如 `Bootloader`、`Debug`。
2. **功能名称：** 用大驼峰，单词首字母大写，单词之间不加下划线。
3. **分隔与统一：** 前缀和功能名称之间只用一个下划线；同一模块别混用几种前缀。

下面只看函数名：

```text
AHT21_ReadTemperature
AT24Cxx_WriteByte
W25Qxx_ReadData
IIC_Init
Bootloader_JumpToApp
Debug_PrintLog
```

函数前缀可以保留惯用大小写，对应的 `.c`、`.h` 文件仍用全小写，多个单词用下划线隔开，如 `w25qxx_handler.c`。这样也能减少 Windows、Linux 对文件名大小写处理不同带来的兼容问题。第三方库和自动生成文件保留原命名即可。

## 2. 声明与接口使用规范

### 2.1 头文件包含

`.c` 的第一条 `#include` 必须是自己对应的 `.h`，如 `xx.c` 先包含 `xx.h`。自己模块的头文件单独成组，其余再按层级从下往上排：C 标准库 → 芯片 SDK / HAL → 中间件 → 用户驱动或业务模块。

同层连续写，层与层之间空一行；其余头文件有先后依赖，就先满足依赖。下面以 `led_task.c` 展示顺序，用不到的头文件不要包含。

```c
#include "led_task.h"              /* Module header                           */

#include <stdint.h>                /* C standard library                      */
#include <stddef.h>

#include "stm32f4xx_hal.h"         /* MCU SDK / HAL                           */

#include "FreeRTOS.h"              /* Middleware                              */
#include "task.h"
#include "queue.h"

#include "bsp_led_driver.h"        /* User modules                            */
#include "bsp_led_handler.h"
```

**头文件要能独立使用：** 自己的声明依赖什么，就包含什么，别等使用方提前帮忙包含。

- `b.h` 的接口用到了 `a.h` 的类型、宏等，就在 `b.h` 包含 `a.h`，然后让 `b.c` 包含 `b.h`。
- 只有 `b.c` 的实现用到 `a.h`，就在 `b.c` 包含，不必把它带进 `b.h`。

下面按文件展示包含关系，其余内容省略。

情况一：`b.h` 的接口依赖 `a.h`。

```c
/* b.h */
#include "a.h"                     /* User modules                            */

/* b.c */
#include "b.h"
```

情况二：只有 `b.c` 的实现依赖 `a.h`。

```c
/* b.c */
#include "b.h"

#include "a.h"                     /* User modules                            */
```

### 2.2 声明

**跨文件共享变量（`extern`）**

- 在变量所属模块的 `.c` 中定义一次，在对应 `.h` 中用 `extern` 声明。
- 其他模块包含这个 `.h` 来使用，别在使用方再抄一份 `extern`。
- 只在当前 `.c` 使用的文件级变量加 `static`，不用对外声明。

下面分别是三个文件的节选：

```c
/* a.h */
#include <stdint.h>                /* C standard library                      */

extern uint8_t g_update_request;

/* a.c */
#include "a.h"

uint8_t g_update_request = 0U;

/* b.c */
#include "b.h"

#include "a.h"                     /* User modules                            */

/**
 * @brief Handle and clear a pending update request.
 */
static void B_Process(void)
{
    if (0U != g_update_request)
    {
        /* Handle the update request here. */
        g_update_request = 0U;
    }
}
```

**函数声明：** 对外函数在所属模块的 `.h` 声明，在 `.c` 实现；使用方包含对应头文件。内部函数加 `static`，声明和定义留在当前 `.c`；需要提前声明时，把原型放在调用位置之前。定义的返回类型、参数和接口约定要与声明一致。

下面是 `device.h` 的声明区节选。状态类型放在 `device_status.h`，定义见 2.3。

```c
#include "device_status.h"         /* User modules                            */

/********************************* Declaring **********************************/

/**
 * @brief Initialize the device.
 * @return device_status_t : Initialization result.
 * @retval DEVICE_OK       The device is ready.
 * @retval DEVICE_PENDING  Initialization is still in progress.
 * @retval DEVICE_RESOURCE A required resource is unavailable.
 * @retval DEVICE_ERROR    Initialization failed.
 */
device_status_t Device_Init(void);

/********************************* Declaring **********************************/
```

### 2.3 使用规范

**1. 局部变量先赋初值**

定义局部变量时就给初值，别把未初始化的值带进后面的流程。下面是函数内片段：

```c
    uint8_t  byte_value  = 0U;
    uint32_t blink_times = 0U;
```

**2. 相等判断，常量放左边**

测试相等时，常数、宏、枚举放在 `==` 左边；`!=` 也按这个顺序写。下面是返回 `device_status_t` 的函数内片段：

```c
    if (0U == blink_times)
    {
        return DEVICE_PARAMETER;
    }
```

**3. 所有传入参数先校验，再使用**

传入的参数都要检查，普通数值、枚举、指针和接口对象都不能漏；内部函数也按这个要求来。先校验，再访问成员、改状态或创建资源。

- 数值看业务范围，枚举看允许项，多个参数还要检查组合关系。
- 指针先判空；带长度的缓冲区还要确认长度和访问范围。允许传 `NULL` 的可选参数，要先约定好它代表什么。
- 接口对象检查必需的回调，函数指针先检查再调用；对象状态和资源是否可用也要一起看。
- 不合法就尽早返回对应错误，别带着无效参数继续往下跑。

下面检查只读的配置指针 `p_config`。这个例子约定周期和次数都大于零，仍是函数内片段：

```c
    if (NULL == p_config)
    {
        return DEVICE_PARAMETER;
    }

    if ((0U == p_config->cycle_time_ms) || (0U == p_config->blink_times))
    {
        return DEVICE_PARAMETER;
    }
```

非空也不一定有效，还要确认所指对象的生命周期、对象状态和访问范围没问题，不能靠判空证明地址一定可用。用到 `NULL` 的文件要包含提供它的头文件，如 `<stddef.h>`。

**4. 函数返回值**

**① 枚举返回值**

重要接口或状态较多时，优先用状态枚举。负值表示错误，非负的有效业务状态表示正常；具体结果按枚举常量判断。

```c
typedef enum
{
    DEVICE_OK        =    0,  /* Operation completed.                         */
    DEVICE_PENDING   =    1,  /* Operation in progress.                       */
    DEVICE_ERROR     =   -1,  /* General error.                               */
    DEVICE_TIMEOUT   =   -2,  /* Operation timed out.                         */
    DEVICE_RESOURCE  =   -3,  /* Invalid state or unavailable resource.       */
    DEVICE_PARAMETER =   -4,  /* Invalid parameter or interface.              */
    DEVICE_NOMEMORY  =   -5,  /* Insufficient memory.                         */
    DEVICE_ISR       =   -6,  /* Invalid interrupt context.                   */
    DEVICE_RESERVED  = 0xFF,  /* Placeholder; not a normal result.            */
} device_status_t;  /* Device operation status */
```

`DEVICE_OK` 表示操作完成，`DEVICE_PENDING` 表示还在处理中，别把两者当成一回事。`DEVICE_RESERVED` 只用于占位，不作为正常业务结果。

**② 普通状态返回值**

不用枚举的普通状态接口，默认用 `int`：**0 表示成功，负值表示各类错误**，不用正值表示成功或失败。错误码的含义写进函数注释。

下面的声明用到了 `uint8_t`、`uint16_t`，所在头文件要包含 `<stdint.h>`。

```c
/**
 * @brief Write data to the device.
 * @param[in] p_data : Valid input buffer; must not be NULL.
 * @param[in] size   : Number of bytes to write; must be greater than zero.
 * @retval 0  Write completed.
 * @retval -1 Invalid parameter.
 * @retval -2 Communication failed.
 */
int Device_Write(const uint8_t * const p_data, uint16_t size);
```

调用时用有符号变量接收，并明确判断。下面是返回 `int` 的函数内片段：

```c
    const uint8_t  data[] =           {1U, 2U, 3U};
    const uint16_t size   = (uint16_t)sizeof(data);
    int            result =                      0;

    result = Device_Write(data, size);
    if (0 != result)
    {
        return result;
    }
```

**③ 数据返回值及接口同步**

返回文件长度、处理数量等数据的接口，可以保留正常数据，用负值表示错误；返回字节、CRC、状态标志等实际数据的接口，按数据本身的含义使用。

第三方库接口保持原有约定。接口约定有变化时，声明、实现、调用、相关类型和注释一起改，别只改一头。

**④ 函数调用**

有返回结果就接住并检查：状态枚举按枚举常量判断，普通状态按 0 / 负值判断，返回数据按实际含义检查。`void` 调用不用判断。

下面是返回 `device_status_t` 的函数内片段；`Device_Init` 的声明见 2.2。除 `DEVICE_OK` 外的结果交给上层处理，包含还没完成的 `DEVICE_PENDING`。

```c
    device_status_t status = DEVICE_RESERVED;

    status = Device_Init();
    if (DEVICE_OK != status)
    {
        return status;
    }
```

**5. 关键字使用**

**const：确定不需要修改的对象就加上。** 数组也一样。指针要分清是“通过它不能改内容”，还是“指针本身不能换地址”。下面用局部声明对比这几种写法：

```c
    const uint8_t levels[] = {0U, 1U, 2U};
    uint32_t      value    =           0U;

    const uint32_t *       p_value     = &value;  /* Read-only access.        */
    uint32_t * const       p_fixed     = &value;  /* Fixed pointer.           */
    const uint32_t * const p_read_only = &value;  /* Fixed; read-only.        */
```

**volatile：硬件寄存器、会被中断等异步修改的共享对象，要加上。** 告诉编译器这个值可能在当前流程外改变，后续读取不能总用上次的值代替。比如所属 `.c` 中的中断共享标志：

```c
static volatile uint32_t sg_event_flags = 0U;
```

它限制的是编译器对相关访问的优化，不负责关闭 CPU 缓存，也不保证原子性或线程同步。

**static：不对外暴露的模块内部函数和文件级变量，都加上。** 放在所属 `.c` 内，不在 `.h` 对外声明。

```c
/* In the owning .c file. */
static uint8_t sg_is_inited = 0U;

/**
 * @brief Reset the module initialization state.
 */
static void Device_ResetState(void)
{
    sg_is_inited = 0U;
}
```

普通局部变量不用因此加 `static`；需要跨调用保留值时才加，它会记住上次的值。


**6. 调试日志统一用条件编译管理**

参数不合法、执行结果不符合预期时，可以输出调试日志。工程里统一使用调试开关，开发时开启，发布时按需关闭；别逐处手工删日志。

下面用数值开关 `DEVICE_DEBUG_ENABLE`，`(1U)` 开启、`(0U)` 关闭，搭配 `#if`。如果选用空宏，就搭配 `#ifdef`。日志接口由 `debug.h` 提供，下面是函数内片段：

```c
    if (NULL == p_config)
    {
#if DEVICE_DEBUG_ENABLE
        log_d("Invalid config pointer.");
#endif  /* DEVICE_DEBUG_ENABLE */
        return DEVICE_PARAMETER;
    }
```

开关只包日志。参数检查、错误返回、资源回退和状态更新都放在开关外，关掉日志后，程序仍按同样的逻辑运行。日志参数里也别夹带赋值、自增等业务操作。

**7. 资源创建失败要回退，正常结束也要释放**

创建队列、线程、内存等资源时，谁创建、谁持有、谁释放，要交代清楚；借来的接口或资源不要擅自释放。

- 每创建一个资源就检查结果。后续失败时，把这次已经创建成功的资源按相反顺序释放，不能只返回错误就走。
- 多个资源尽量先用局部句柄接住，全部成功后再交给对象；失败时别留下半初始化的状态，也别误删对象原本就有的资源。
- 释放后清空句柄、恢复状态，返回原来的错误。正常销毁也要有对应流程，别只处理创建失败。
- 线程、中断或回调仍在访问资源时，先停止使用或解绑，再释放，避免资源没了还在被访问。

下面 3.2.7 用两个队列演示：第二个创建失败，就删除第一个；两个都成功，才把句柄交给对象。

**8. 结构体对象用点号，结构体指针用箭头**

对象用 `.`，指针通常直接用 `->`；明确解引用后再访问，就写 `(*p_config).member`，括号别漏掉。先确认指针有效，再访问成员。

下面的 `p_config` 是已经校验过的只读配置指针：

```c
    const led_config_t config           =              {100U, 3U};
    const uint32_t     object_cycle_ms  =    config.cycle_time_ms;
    const uint32_t     pointer_cycle_ms = p_config->cycle_time_ms;
    const uint32_t     blink_times      = (*p_config).blink_times;
```

## 3. 代码与注释的排版规范

### 3.1 整体规范

**代码排版**

1. 每级缩进 4 个空格，1 Tab = 4 Spaces。
2. 整行不超过 80 列，代码、注释都算在内；放不下就换行，别靠挤掉必要空格来凑。

**注释排版**

文件头上下边框，以及 Includes、Defines、Declaring 等一级分界线，严格占满 80 列；分区首尾使用同名横线。

结构体内部、函数大步骤等局部分组用二级分界线，统一 60 列；函数子步骤需要再分时，用 40 列的三级分界线。列数包含缩进、空格和注释定界符，标题居中；左右不能完全平分时，只差一个星号。

代码里的注释统一用英文。成员说明和类型结束说明各有各的排法，按下面来。

### 3.2 局部规范

按文件从头到尾整理，每一部分先讲代码排版，再讲注释排版。短示例只展示相关片段，完整 `.c` 仍要带上文件头、实际依赖和分区横线；`.c` 本身不套头文件保护宏。

#### 3.2.1 文件头注释

**注释排版**

沿用现有模板：版权与许可、文件名、依赖、作者、功能简介、使用方法与处理流程、版本、注意事项都保留，内容按实际模块填写。

正文左侧的 ` *` 对齐，上下边框按一级分界线处理。下面用本节的演示接口填写模板，不必把示例内容原样搬进每个模块。

```c
/*******************************************************************************
 * Copyright (C) 2026 JesMicro.
 *
 * All Rights Reserved.
 *
 * @file bsp_led_driver.c
 *
 * @par dependencies
 * - bsp_led_driver.h
 * - stddef.h
 * - debug.h
 *
 * @author Jace | Development Dept. | JesMicro
 *
 * @brief Implements LED driver initialization and control.
 *
 * Processing flow:
 *
 * Validate input parameters and driver state.
 * Bind the interfaces and initialize the driver.
 * Check operation results and roll back on failure.
 * Use conditional compilation to control debug output.
 *
 * @version v1.0 2026-11-01
 *
 * @note 1 tab == 4 spaces! Callback tables must outlive the driver.
 *
 ******************************************************************************/
```

#### 3.2.2 #include 包含部分

**代码排版**

- 第一条 `#include` 必须是本 `.c` 对应的 `.h`，单独成组；其余再按 C 标准库 → 芯片 SDK / HAL → 中间件 → 用户自定义代码排列，有依赖时先满足依赖。
- 同层连续写，层与层之间空一行。只包含实际依赖的头文件。

**注释排版**

- 自己模块的头文件注明 `Module header`；其余每层只在第一条 `#include` 右侧写一次说明，同层后续行不用重复。
- 各层说明的 `/*`、正文起点、`*/` 分别对齐，左右边界都要齐。
- 右端尽量收在第 80 列；空间不够时按组调整，或把长说明换行，整行仍不超过 80 列。

```c
/********************************** Includes **********************************/

#include "led_task.h"              /* Module header                           */

#include <stdint.h>                /* C standard library                      */
#include <stddef.h>

#include "stm32f4xx_hal.h"         /* MCU SDK / HAL                           */

#include "FreeRTOS.h"              /* Middleware                              */
#include "task.h"
#include "queue.h"

#include "bsp_led_driver.h"        /* User modules                            */
#include "bsp_led_handler.h"

/********************************** Includes **********************************/
```

#### 3.2.3 宏定义（#define）

**代码排版**

同一组宏的名称、值或表达式分列对齐。短宏可以适当加大列间距，不必全挤在左边；只调空格，不改含义。

**注释排版**

- 普通宏的说明放右侧，用 `/* ... */`。
- 同组的注释开头、正文起点和结尾分别对齐，右端尽量到第 80 列。
- 注释区或正文可以按组整体右移，避免短说明贴在左边、末尾拖一长段空白；不要逐行随意挪位置。
- `#endif` 后的说明仍紧凑写，不参与右对齐。

```c
/********************************** Defines ***********************************/

#define LED_INITIALIZED      (1U)  /*     The object is initialized.          */
#define LED_UNINITIALIZED    (0U)  /*     The object is not initialized.      */

/********************************** Defines ***********************************/
```

#### 3.2.4 枚举、结构体与联合体

**代码排版**

- 文件级定义的左、右花括号都从第 1 列开始，换行写，不能错开。
- 内部成员统一缩进 4 个空格。
- 有赋值时，`=` 同列、数值右对齐、逗号同列；没有赋值的成员按类型、名称分列，分号对齐。
- 函数指针成员分成三列：返回类型左对齐，`(*name)` 的右边界对齐，参数列表从同一列开始。函数指针与参数列表之间留一个空格。

**注释排版**

- 元素或成员的说明写在行末，同组 `/*`、正文起点和 `*/` 分别对齐，最右端收在第 80 列。
- 不同组的注释起点不强求相同；能对齐就尽量对齐，右边统一收齐。
- 内部分组横线用二级分界线，宽度包含前导的 4 个空格。
- 类型整体的简短说明放在 `} type_t;`、`};` 或单行类型别名的结尾，用紧凑的 `/* ... */`，不参与右对齐；前面不用再写一遍概括性说明。

类型的排法沿用 `.h` 规范。下面仍用 `bsp_led_driver.h` 的类型区举例，需包含 `<stdint.h>` 和 `"device_status.h"`；操作状态使用 2.3 的 `device_status_t`。只在 `.c` 内部使用的类型，也按这个格式排，不必搬到 `.h` 对外公开。

```c
typedef enum led_blink_mode
{
    LED_BLINK_1_3         =    0,  /* On for one quarter of the cycle.        */
    LED_BLINK_1_2         =    1,  /* On for one third of the cycle.          */
    LED_BLINK_1_1         =    2,  /* On for one half of the cycle.           */
    LED_BLINK_UNSPECIFIED = 0xFF,  /* Blink ratio not specified.              */
} led_blink_mode_t;  /* LED on/off duration ratio */

typedef struct led_ops
{
    device_status_t     (*pf_led_on) (void);  /* Turn on the LED.             */
    device_status_t    (*pf_led_off) (void);  /* Turn off the LED.            */
    device_status_t (*pf_led_toggle) (void);  /* Toggle the LED.              */
} led_ops_t;  /* LED operation callbacks */

typedef struct time_base
{
    uint32_t (*pf_get_timestamp) (void);  /* Read the millisecond count.      */
} time_base_t;  /* Millisecond time base */

typedef device_status_t (*pf_delay_ms_t) (uint32_t delay_ms);  /* Delay in ms */

typedef union led_storage
{
    uint32_t       raw;  /* Raw 32-bit value.                                 */
    uint8_t  bytes[4U];  /* Four bytes of shared storage.                     */
} led_storage_t;  /* Shared storage */

typedef struct bsp_led_driver
{
    /******************* Internal State *******************/
    uint8_t is_inited;  /* Initialization flag.                               */

    /****************** Blink Parameters ******************/
    uint32_t         one_iteration_time_ms;  /* Cycle duration in ms.         */
    uint32_t                   blink_times;  /* Number of blinks.             */
    led_blink_mode_t        led_blink_mode;  /* On/off duration ratio.        */

    /********************* Interfaces *********************/
    const led_ops_t   *p_led_ops_inst;  /* Hardware callbacks.                */
    const time_base_t    *p_time_base;  /* Millisecond time base.             */
    pf_delay_ms_t         pf_delay_ms;  /* Delay callback in ms.              */
} bsp_led_driver_t;  /* Caller-owned LED driver */
```

#### 3.2.5 变量定义、初始化与赋值

**代码排版**

同一作用域、同一组变量按列排，别拿整个文件里最长的名字硬套所有地方；类型和修饰符的含义不变，只调空格。

1. **仅定义、不初始化：** 类型左对齐，变量名右边界和分号同列。下面演示文件级静态变量；普通局部变量仍按 2.3 先赋初值。

```c
static uint8_t    sg_led_level;
static uint32_t sg_blink_times;
```

2. **定义并初始化：** 类型左对齐，变量名左对齐，`=` 同列；初值右对齐，分号同列。下面是函数内片段：

```c
    uint8_t  led_level   =   1U;
    uint32_t blink_times =  10U;
    uint32_t cycle_ms    = 100U;
```

3. **赋值或更新值：** 变量名或成员表达式左对齐，`=` 同列，右侧的值右对齐，分号同列。`+=`、`-=` 等复合赋值也让等号落在同列。

```c
    led_level    =             0U;
    blink_times +=             1U;
    cycle_ms     = LED_ON_TIME_MS;
```

同组排不进 80 列，就缩小分组或把长表达式换行，别为了对齐把一行拉得过长。

**注释排版**

有说明再写注释，不用给每个变量都补一句。行末说明按同组对齐，空间够时右端尽量到第 80 列；放不下就移到变量上方，保持短小。

#### 3.2.6 函数声明与定义

**代码排版**

- 声明和定义的参数都沿用 `.h` 的排法：放得下就写一行，参数过长再换行；换行后，每个参数单独一行。
- 类型左对齐、参数名右对齐，行尾逗号同列；`*`、`const` 等也按列对齐，只调空格，不改变修饰关系。
- 多行参数的逗号放在第 80 列，最后一个参数不带逗号，名称右边界与前面的参数一致。声明结束的 `);`、定义参数结束的 `)` 单独一行，右端收在第 80 列；定义的 `{` 另起一行，从第 1 列开始。

**注释排版**

沿用当前的 Doxygen 格式，放在声明或定义前；字段和说明方式保持现状，不另外加新要求。下面保留对应 `.h` 中的原型作为多行排版示例，`.c` 定义时参数保持一致，函数体示例见 3.2.7。

```c
/**
 * @brief Instantiate a caller-owned LED driver and bind its interfaces.
 *
 * Processing steps:
 * 1. Check pointers, initialization state and required callbacks.
 * 2. Bind the interfaces and reset blink parameters.
 * 3. Mark the object initialized after all checks pass.
 *
 * @param[in,out] p_self      : Zeroed object with pf_delay_ms already bound.
 * @param[in]     p_led_ops   : Persistent LED operation callbacks.
 * @param[in]     p_time_base : Persistent millisecond time-base interface.
 *
 * @return device_status_t : Instantiation result.
 * @retval DEVICE_OK        The object is ready.
 * @retval DEVICE_PARAMETER A required pointer or callback is NULL.
 * @retval DEVICE_RESOURCE  The object is already initialized.
 *
 * @note On/off, timestamp and delay callbacks are required; toggle is optional.
 *       The caller supplies the object memory; this function allocates none.
 *       Invalid arguments leave the object unchanged.
 *       Initialize the hardware first. Keep the interface tables valid while
 *       the driver is in use; the driver reads them without modifying them.
 */
device_status_t LEDDriver_Instantiate(
                                    bsp_led_driver_t  * const            p_self,
                                    const led_ops_t   * const         p_led_ops,
                                    const time_base_t * const       p_time_base
                                                                              );
```

#### 3.2.7 函数内部与流程控制

**代码排版**

- 函数体、条件、循环和独立代码块的 `{`、`}` 都另起一行，同一层级在同一列垂直对齐。
- 每深入一个代码块，就比上一层多缩进 4 个空格；退出代码块时退回原来的列，别让缩进忽深忽浅。
- 变量定义和赋值继续按 3.2.5 分组对齐。函数里的 `#if`、`#ifdef`、`#endif` 从第 1 列开始，里面的业务代码保留当前块的缩进。

**注释排版**

- 步骤分界线独占一行，上方空一行，与上一段代码或步骤分开；下方不空行，直接接对应代码。相邻的二级、三级分界线之间仍空一行，区分层级。
- 大步骤用二级分界线，60 列，写成 `1. Check arguments`、`2. Create queues` 这样的“编号 + 短标题”。
- 大步骤里确实还要细分时，用 40 列的三级分界线，编号跟着上一级走，如 `2.1`、`2.2`。不用给每个 `if` 都加横线。
- 分界线跟当前代码层级一起缩进，60 / 40 列都包含前导空格。标题放不下，就缩短标题或改成普通短注释，别越过幅宽。
- 其他关键逻辑用简短英文说明，通常放在对应代码上方；短说明也可以放行末，不要求凑满第 80 列。
- 需要说明的地方可以多写几处，每处讲清“这步做什么”或“为什么这样做”就够了,不需要长篇大论。需要写注释的地方可以多一点，但语言要简洁凝练，不要像最开始在函数定义时那样长篇大论；参数、返回值、完整流程留在函数外的 Doxygen 注释里，内部不用再讲一遍。

下面节选自 `device.c`：`device.h` 提供 `device_status_t`，队列接口来自 FreeRTOS，日志来自 `debug.h`。对象先清零，在交给其他任务之前创建资源；正常销毁时先停止使用，再删除两个队列并清空对象句柄。

```c
#include "device.h"                /* Module header                           */

#include <stddef.h>                /* C standard library                      */
#include <stdint.h>

#include "FreeRTOS.h"              /* Middleware                              */
#include "queue.h"
#include "debug.h"

#ifndef DEVICE_DEBUG_ENABLE
#define DEVICE_DEBUG_ENABLE (1U)   /* Enable debug output.                    */
#endif  /* DEVICE_DEBUG_ENABLE */

#define DEVICE_QUEUE_DEPTH (8U)    /* Queue item count.                       */

typedef struct device_resources
{
    QueueHandle_t p_command_queue;  /* Command queue handle.                  */
    QueueHandle_t   p_event_queue;  /* Event queue handle.                    */
} device_resources_t;  /* Owned queue resources */

/**
 * @brief Create both queues and transfer ownership to the object.
 * @param[in,out] p_self : Valid, zeroed object with no active users.
 * @return device_status_t : Resource creation result.
 * @retval DEVICE_OK        Both queues are owned by the object.
 * @retval DEVICE_PARAMETER The object pointer is NULL.
 * @retval DEVICE_RESOURCE  The object already owns a queue.
 * @retval DEVICE_NOMEMORY  Queue creation failed; new resources released.
 * @note Call before publishing the object to other tasks.
 */
static device_status_t Device_CreateResources(device_resources_t * const p_self)
{
    QueueHandle_t p_command_queue = NULL;
    QueueHandle_t p_event_queue   = NULL;

    /***************** 1. Check arguments *****************/
    if (NULL == p_self)
    {
#if DEVICE_DEBUG_ENABLE
        log_d("Invalid resource object.");
#endif  /* DEVICE_DEBUG_ENABLE */
        return DEVICE_PARAMETER;
    }

    if ((NULL != p_self->p_command_queue) ||
        (NULL != p_self->p_event_queue))
    {
        return DEVICE_RESOURCE;
    }

    /****************** 2. Create queues ******************/

    /******* 2.1 Command queue ********/
    p_command_queue = xQueueCreate(DEVICE_QUEUE_DEPTH, sizeof(uint32_t));
    if (NULL == p_command_queue)
    {
        return DEVICE_NOMEMORY;
    }

    /******** 2.2 Event queue *********/
    p_event_queue = xQueueCreate(DEVICE_QUEUE_DEPTH, sizeof(uint32_t));
    if (NULL == p_event_queue)
    {
        /* Release the queue created in step 2.1. */
        vQueueDelete(p_command_queue);
        p_command_queue = NULL;
#if DEVICE_DEBUG_ENABLE
        log_d("Event queue creation failed.");
#endif  /* DEVICE_DEBUG_ENABLE */
        return DEVICE_NOMEMORY;
    }

    /**************** 3. Commit ownership *****************/
    /* Publish handles only after both queues exist. */
    p_self->p_command_queue = p_command_queue;
    p_self->p_event_queue   =   p_event_queue;

    return DEVICE_OK;
}
```
