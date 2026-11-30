# 远程 DSH 使用说明

三台电脑需要开机并连接当前可互通的局域网。手机继续使用现有方式连接本机桌面版 DSH。

在本机 PowerShell 中分别运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File 'F:\kaifa\xiangmu\kaifa\XueXiaoTanHuan\remote-dsh-open.ps1' -Computer jimu15
powershell -NoProfile -ExecutionPolicy Bypass -File 'F:\kaifa\xiangmu\kaifa\XueXiaoTanHuan\remote-dsh-open.ps1' -Computer host46
```

脚本建立 SSH 本地转发，从远程日志读取当前登录地址并在本机浏览器打开；不会把 token 写入本文件。本机地址分别是 `http://127.0.0.1:3081/` 和 `http://127.0.0.1:3082/`，新的浏览器会话首次访问需要通过脚本完成登录。

Ubuntu 服务配置为用户服务且开启 linger；Windows 任务在 zkl 账户登录时启动，用户注销或重启后未登录时不能保证可用。机器重启恢复情况尚未实测。

本机 PowerShell 使用 `ssh host9` 或 `ssh host46` 连接远程机。不要将登录链接、密码或私钥发到聊天中。

当前本机 SSH 只监听原虚拟网卡地址，不保证远程机能主动 SSH 登录本机。现在已验证的是本机主动连接两台远程机，以及两台远程机的 SSH 端口互相可达；远程机之间的密钥登录和远程机主动登录本机还没有验证。

关闭两个本机转发时，在 PowerShell 运行：

```powershell
Get-CimInstance Win32_Process -Filter "Name='ssh.exe'" | Where-Object { ($_.CommandLine -match '127\.0\.0\.1:3081:127\.0\.0\.1:3080' -and $_.CommandLine -match '\bhost9\b') -or ($_.CommandLine -match '127\.0\.0\.1:3082:127\.0\.0\.1:3080' -and $_.CommandLine -match '\bhost46\b') } | ForEach-Object { Stop-Process -Id $_.ProcessId }
```

需要再次使用时，重新运行上面的打开命令。若查看进程时提示权限不足，请以管理员身份打开 PowerShell。
