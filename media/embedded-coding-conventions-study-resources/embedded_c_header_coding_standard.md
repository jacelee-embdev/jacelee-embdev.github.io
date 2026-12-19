# 嵌入式代码规范_h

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
    uint32_t blink_times = 3U;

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

按层级从下往上排：C 标准库 → 芯片 SDK / HAL → 中间件 → 用户驱动或业务模块。

同层连续写，层与层之间空一行；有先后依赖，就先满足依赖。下面只展示顺序，用不到的头文件不要包含。

```c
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

**函数声明：** 对外函数在所属模块的 `.h` 声明，在 `.c` 实现；使用方包含对应头文件。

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
    uint8_t byte_value   = 0U;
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

**3. 指针先检查，再使用**

使用前先判空，再解引用或调用；函数指针也一样。下面检查只读的配置指针 `p_config`，仍是函数内片段：

```c
    if (NULL == p_config)
    {
        return DEVICE_PARAMETER;
    }

    if (0U == p_config->blink_times)
    {
        return DEVICE_PARAMETER;
    }
```

非空也不一定有效，还要确认所指对象的生命周期、对象状态和访问范围没问题。用到 `NULL` 的文件要包含提供它的头文件，如 `<stddef.h>`。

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
    const uint8_t data[] = {1U, 2U, 3U};
    const uint16_t size = (uint16_t)sizeof(data);
    int result = 0;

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
    uint32_t value = 0U;

    const uint32_t *p_value = &value;             /* Read-only access.        */
    uint32_t * const p_fixed = &value;            /* Fixed pointer.           */
    const uint32_t * const p_read_only = &value;  /* Read-only; fixed pointer.*/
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

## 3. 代码与注释的排版规范

### 3.1 整体规范

**代码排版**

1. 每级缩进 4 个空格，1 Tab = 4 Spaces。
2. 整行不超过 80 列，代码、注释都算在内；放不下就换行，别靠挤掉必要空格来凑。

**注释排版**

文件头上下边框，以及 Includes、Defines、Declaring 等一级分界线，严格占满 80 列；分区首尾使用同名横线。

结构体内部等局部分组用二级分界线，统一 60 列。列数包含缩进、空格和注释定界符，标题居中；左右不能完全平分时，只差一个星号。

代码里的注释统一用英文。成员说明和类型结束说明各有各的排法，按下面来。

### 3.2 局部规范

按文件从头到尾整理，每一部分先讲代码排版，再讲注释排版。短示例只展示相关片段，完整文件仍要带上文件头、保护宏、实际依赖和分区横线。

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
 * @file bsp_led_driver.h
 *
 * @par dependencies
 * - stdint.h
 * - device_status.h
 *
 * @author Jace | Development Dept. | JesMicro
 *
 * @brief Declares caller-owned LED drivers and their callback interfaces.
 *
 * Processing flow:
 *
 * Initialize the hardware and prepare persistent callback tables.
 * Zero the driver object and bind its delay callback.
 * Instantiate the driver, then use the initialized object for LED control.
 * Check each operation result before continuing.
 *
 * @version v1.0 2026-11-01
 *
 * @note 1 tab == 4 spaces! Callback tables must outlive the driver.
 *
 ******************************************************************************/
```

#### 3.2.2 #include 包含部分

**代码排版**

- 通常按 C 标准库 → 芯片 SDK / HAL → 中间件 → 用户自定义代码排列；有先后依赖时，先满足依赖。
- 同层连续写，层与层之间空一行。只包含实际依赖的头文件。

**注释排版**

- 每层只在第一条 `#include` 右侧写一次说明，同层后续行不用重复。
- 各层说明的 `/*`、正文起点、`*/` 分别对齐，左右边界都要齐。
- 右端尽量收在第 80 列；空间不够时按组调整，或把长说明换行，整行仍不超过 80 列。

```c
/********************************** Includes **********************************/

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

下面是演示用 `bsp_led_driver.h` 的类型区，需包含 `<stdint.h>` 和 `"device_status.h"`。操作状态使用 2.3 的 `device_status_t`；枚举、回调和接口类型在这里一并列出，方便核对。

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

#### 3.2.5 函数原型声明

**代码排版**

- 原型放得下就写一行，参数过长再换行；换行后，每个参数单独一行。
- 类型左对齐、参数名右对齐，行尾逗号同列；`*`、`const` 等也按列对齐，只调空格，不改变修饰关系。
- 多行参数的逗号放在第 80 列，最后一个参数不带逗号，名称右边界与前面的参数一致；结束的 `);` 单独一行，收在第 80 列。

**注释排版**

沿用当前的 Doxygen 格式，放在原型前；字段和说明方式保持现状，不另外加新要求。下面接着使用上一节的类型，演示多行原型和函数注释：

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
