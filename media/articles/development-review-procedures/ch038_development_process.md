##### 建立基础工程

> 使用 CubeMX 或现有工程，完成芯片、时钟、引脚和外设配置。[可编译、可下载、可运行]

##### 提交基础版本

> 配置 `.gitignore`，提交一个可正常运行的起始版本。

##### 编码开发

> 实现功能，每完成一小部分就编译验证并适当提交。

##### 功能测试

> 测试完整功能，确认结果符合预期，并记录必要的数据。

##### 规范

> 依据独立的《嵌入式代码规范》整理代码，删除临时和无用内容。

##### 回归测试
> 整理代码后重新编译、下载和测试，确认功能没有被破坏。

##### 总结复盘

> 总结核心原理、关键配置、遇到的问题及解决方法。

##### 编写 README

> 说明项目目的、使用环境、硬件连接、运行方法和实验结果。翻译至英文版。

##### 提交并推送

> 检查 `git status` 和改动内容，确认无误后提交并推送云端。



##### 常用 Git 命令

```bash
//初始化
git init
    
//创建并切换到本地分支
git checkout -b ...

//添加文件并提交
git add .

//查看即将提交的文件
git status

//创建第一次提交
git commit -m "Initial commit: ..."

//关联远程仓库
git remote add origin git@github.com:YOUR-USERNAME/YOUR-REPOSITORY.git

//检查远程仓库地址
git remote -v
    
//推送到远程非主分支
git push -u origin ...

//后续提交
git add .
git commit -m "更新说明"
git push
```

