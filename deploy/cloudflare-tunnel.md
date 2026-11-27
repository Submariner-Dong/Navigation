# 远程答辩部署：校园机器 + Cloudflare Tunnel

> 适用场景：评委不在现场，需要把网页版通过公网 URL/二维码发给评委。
>
> 关键限制：同济 AI（`agi.tongji.edu.cn`）是校园内网 `10.67.0.x`，**公网云服务器调不到**。所以网页必须跑在一台能上校园网的机器上，再用隧道把 3001 端口暴露到公网。

---

## 一、最快方案：临时隧道（免费，5 分钟）

### 1. 准备一台答辩期间能一直开着的校园网电脑

- 实验室台式机最好；笔记本也可以，但要插电源、设置“合盖不睡眠”。
- 确认能访问 `https://agi.tongji.edu.cn`。
- 关闭系统自动更新重启、关闭休眠：
  ```powershell
  powercfg /change standby-timeout-ac 0
  powercfg /change hibernate-timeout-ac 0
  ```

### 2. 启动网页服务

```powershell
cd NavigationWeb
powershell -ExecutionPolicy Bypass -File .\start-demo.ps1
```

或手动：

```powershell
cd NavigationWeb\client
npm install
npm run build
cd ..\server
npm install
npm start
```

确认 `http://localhost:3001` 能打开，`/api/health` 里 `ai.configured=true`、`expert.kb.chunks>0`。

### 3. 安装 cloudflared

```powershell
winget install --id Cloudflare.cloudflared
```

或下载：

```text
https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
```

改名为 `cloudflared.exe`，放到 `C:\Windows\System32` 或项目目录并加入 PATH。

### 4. 开隧道

```powershell
cloudflared tunnel --url http://localhost:3001
```

终端会输出：

```text
Your quick Tunnel has been created! Visit it at:
https://xxxx-xxxx-xxxx.trycloudflare.com
```

这个就是公网地址。

### 5. 生成二维码

1. 浏览器打开 `https://xxxx-xxxx-xxxx.trycloudflare.com/#/qr`；
2. 确认页面里显示的地址不是 localhost；
3. 点「下载二维码」，放进 PPT 或打印；
4. **用手机蜂窝网络（不要连校园 Wi-Fi）扫一遍**，确认能打开、能问专家。

### 6. 答辩期间

- 不要关闭终端窗口，不要重启电脑/隧道；
- 临时隧道地址重启后会变，二维码会失效；
- 答辩结束再关。

---

## 二、稳定方案：命名隧道 + 自己的域名（推荐正式答辩）

临时隧道适合测试；如果担心地址变化，用命名隧道：

1. 有一个托管在 Cloudflare 的域名（没有的话买一个，一年几十块，不需要买服务器）；
2. 登录并创建隧道：
   ```powershell
   cloudflared tunnel login
   cloudflared tunnel create qingya
   cloudflared tunnel route dns qingya qingya.你的域名.com
   ```
3. 启动：
   ```powershell
   cloudflared tunnel run --url http://localhost:3001 qingya
   ```
4. 公网地址固定为 `https://qingya.你的域名.com`，二维码不会变。

---

## 三、常见问题

### Q1：评委打不开 / 很慢

- 先用手机蜂窝网络测试，排除校园 Wi-Fi 限制；
- Cloudflare 免费隧道在部分地区/网络可能不稳定，准备 ngrok 作为备用；
- 提前录一段 3 分钟演示视频，隧道挂了直接放视频。

### Q2：电脑休眠了怎么办

```powershell
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
```

笔记本还要在“电源选项 → 合盖时”设置为“不采取任何操作”。

### Q3：能不能买云服务器解决

- 能，但**云服务器调不到校园内网的 `agi.tongji.edu.cn`**；
- 除非学校提供公网 AI 网关，或你换公网大模型 API；
- 所以“买服务器”不是当前最优解，先试隧道。

### Q4：安全吗

- 公网暴露的是你的电脑 + 这个网页服务；
- `/api/ai` 已按 IP 限流（默认 60 次/分钟）；
- 答辩结束立即关隧道和服务；
- 不要把 `.env`、原始录音、患者转写提交到 git。

### Q5：能不能用 CloudBase / Vercel

- 前端静态资源可以；
- 但后端要调同济 AI，必须能访问校园网；CloudBase/Vercel 调不到；
- 除非把 AI 换成公网 API，或者用隧道把后端留在校园机器上。

### Q6：电脑上打不开 `*.trycloudflare.com`

校园 DNS 可能不解析这个域名（实测返回 NXDOMAIN），但**外网可以解析**（用 1.1.1.1 能查到 Cloudflare IP）。

处理：

- 用**手机蜂窝网络**（不要连校园 Wi-Fi）扫码/打开测试；
- 在电脑上打开 `http://localhost:3001/#/qr`，在「分享地址」输入框里手动填入公网地址，再下载二维码；
- 不要因为电脑打不开就认为隧道失败；以手机蜂窝网络为准。

---

## 四、答辩当天检查清单

- [ ] 电脑插电、关闭睡眠/休眠
- [ ] 校园网正常，`https://agi.tongji.edu.cn/v1/models` 能访问
- [ ] `http://localhost:3001` 正常
- [ ] `/api/health`：`ai.configured=true`，`expert.kb.chunks>0`
- [ ] cloudflared 隧道已开，公网地址已拿到
- [ ] 手机蜂窝网络扫码能打开
- [ ] 二维码已下载/放进 PPT
- [ ] 备用：ngrok 地址 / 演示视频
- [ ] 答辩结束关闭隧道和服务
