<div align="center">

<img src="docs/logo.svg" width="96" height="96" alt="Claude Uploads Cleaner logo">

# Claude Uploads Cleaner

**你知道自己给 Claude 发过多少个文件吗？**
Claude Uploads Cleaner会找出哪些文件仍然有用，只删除不再有人需要的文件。

[English](README.md) · [Français](README.fr.md) · [Español](README.es.md) · 中文 · [العربية](README.ar.md)

<img src="docs/visuals/demo-en.gif" width="420" alt="Claude Uploads Cleaner demo">

> ⚠️ **独立的非官方项目。** 本项目与 Anthropic 无关联，也未获得 Anthropic 的认可或支持。“Claude”是 Anthropic 的商标，此处仅用于说明本工具适用于哪项服务。

</div>

---

你拖进 Claude 对话里的每个 PDF、截图、简历或照片，都会保存在你的账户中，位置是 **设置 → 隐私 → 上传的文件**。几个月下来，可能会有数百甚至上千个文件。claude.ai 只为每个文件提供一个删除按钮，每次都要确认，而且没有“全选”。

**Claude Uploads Cleaner** 会谨慎地替你完成清理。它有三种形式：浏览器扩展、书签工具和 Claude Code 技能（skill）：

1. **分析**：列出你上传的文件，询问你的每个项目和对话哪些文件仍然需要，并把结果展示给你。*不会删除任何内容。*
2. **清理**：在你查看列表并确认之后，只删除所有相关对话都认为没用的文件。

> **黄金法则：只要有疑问，就保留。** 只有在收到该文件的对话明确表示不再需要，或者你自己决定删除时，文件才会被删除。

<p align="center">
  <img src="docs/images/analysis-en.png" alt="分析报告：待删除、存疑和保留的文件" width="860">
  <br><em>分析报告（演示数据）。每个“存疑”文件由你来决定。</em>
</p>

## 功能

| | |
|---|---|
| 🔍 **先分析，后清理** | 就像磁盘清理工具：在你看到列表并确认之前，不会删除任何内容。 |
| 💬 **询问你的对话和项目** | 每个项目和对话（包括新的）都会被询问哪些文件仍然需要。没有文件的对话只读取，从不提问。 |
| ❓ **“存疑”列表** | 回答不清楚、文件名是技术标识、没有回答……都会放进一个列表，由你先检查。 |
| 🔒 **自选保护** | 永远不动的项目、文件名中的受保护词（客户、雇主……）以及最短保留时间（例如最近 30 天的文件一律不动）。 |
| 👯 **重复文件** | 标出完全相同的副本。最新的一份始终保留；多余的副本只有在你同意后才删除。 |
| ⏯️ **中断后继续** | 每一步都会保存进度。如果页面崩溃或网络中断，会从停下的地方继续。 |
| 🧠 **记住回答** | 已回答过的对话不会再被询问，除非你之后又在其中写过内容。节省时间和额度。 |
| ⏱️ **事先估算** | 在任何耗时操作之前，先告诉你要查看多少个对话、大约需要多久，以及提问会消耗一些额度。 |
| 🛠️ **修复模式**（技能版） | 每次运行都会检查页面结构。如果 claude.ai 发生变化，它会停下、提出修复方案、在不删除任何内容的情况下测试，并在使用前征求你的同意。 |
| 📄 **报告** | 三个列表（已删除 / 存疑 / 未改动），提供 HTML 页面和可用 Excel 打开的 CSV 文件，并写明每个文件的原因。 |

## 三种使用方式

| | 适合谁 | 需要什么 |
|---|---|---|
| 🧩 **浏览器扩展**（推荐） | 所有人，包括免费版用户 | 电脑上的 Chrome、Edge 或 Brave |
| 🔖 **书签工具** | 所有人，包括 Firefox 用户 | 任意电脑浏览器 |
| 🤖 **技能** | 使用 Claude Code 的付费用户 | Claude Code 以及 Claude 可以操作的浏览器 |

扩展和书签工具会在 claude.ai 上打开同一个小面板，分 4 步引导你：**读取**（免费，不发送任何内容）、**询问**（可选，会消耗少量额度）、**分析**（不删除任何内容，附带报告）和 **清理**（仅在你确认之后）。面板支持中文、英语、法语、西班牙语和阿拉伯语。使用技能时，由 Claude 完成所有操作、回答你的问题，并在 claude.ai 变化时自动调整。

**使用 Claude 桌面应用？** 请在浏览器中使用本工具：桌面应用和 claude.ai 共用同一个账户和同一批上传文件，所以在浏览器中清理也会清理应用中的文件。桌面应用本身无法运行扩展或书签工具。

## 安装扩展（教程）

该扩展不在 Chrome 网上应用店上架，需要从 GitHub 下载。安装只需两分钟。

1. **下载** [`uploads-cleaner-extension.zip`](https://0lympedegouges.github.io/Claude-uploads-cleaner/uploads-cleaner-extension.zip)（也可以从[安装页面](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html)下载）。
2. **解压**（Windows 上右键 → *全部解压缩…*，Mac 上双击）。你会得到一个 `uploads-cleaner-extension` 文件夹。请把它放在不会被删除的位置，例如 *文档*：如果删除了这个文件夹，扩展也会消失。
3. **打开扩展程序页面**：在地址栏输入 `chrome://extensions`（Edge 中为 `edge://extensions`，Brave 中为 `brave://extensions`）。
4. **打开“开发者模式”**：右上角的开关（Edge 中在左下角）。
5. 点击 **“加载已解压的扩展程序”**，选择 `uploads-cleaner-extension` 文件夹。
6. **固定图标**：点击地址栏旁的拼图图标 🧩，再点击 *Claude Uploads Cleaner* 旁边的图钉。
7. 打开 **claude.ai** 并登录，然后点击 <img src="docs/logo.svg" width="16" height="16" alt="" align="absmiddle"> 图标。会打开一个单独的 claude.ai 窗口，面板就在里面：把它移到角落，在它工作时让它保持在屏幕上（见下文 *为什么要单独的窗口？*）。

**须知。** 扩展只在 claude.ai 上运行，而且只在你点击图标时运行。它会在一个单独的窗口中打开 claude.ai 来完成工作：把这个窗口移到角落，继续使用浏览器即可（只是不要最小化它）。如果你关闭了窗口或页面重新加载，下次点击时会从中断的地方继续读取。它不会读取其他网站，也不会在后台运行。Chrome 启动时可能会提示有开发者模式扩展：对于不在应用店上架的扩展来说这是正常的，关闭提示即可。**更新方法**：下载新的 zip，替换文件夹中的内容，然后在 `chrome://extensions` 中点击该扩展下方的 ↻。**卸载方法**：点击该扩展下方的 *移除*。

**为什么要单独的窗口？** Claude Uploads Cleaner 没有服务器，也从不索要你的密码：它在你自己的浏览器里、在 claude.ai 内部工作。浏览器会让隐藏的标签页和最小化的窗口休眠，这在两个阶段有影响。**读取**（第 1 步）会像你一样逐个打开项目和对话，而休眠的页面会停止加载它们：读取期间请让窗口留在屏幕上（小一点、放在角落或被部分遮挡都可以，最小化不行）。所以扩展会打开单独的窗口：这期间你可以继续在主窗口里浏览。**清理**（第 4 步）会像你一样通过点击删除第一个文件，请让窗口保持可见几秒钟。当面板显示 *快速模式* 后，它会发送与你删除文件时 claude.ai 发送的相同请求，这时你可以最小化窗口：其余文件会继续删除，而且更快。如果你关闭窗口，一切都会停止；下次点击会从中断处继续。要在关闭窗口的情况下完成一切，需要一个保存你 claude.ai 登录信息的服务器，或者让读取也依赖 claude.ai 的内部请求，而 Anthropic 并未公开这些请求、随时可能更改：我们选择不这样做。使用书签工具时，面板会在你当前的 claude.ai 标签页中打开：读取期间请让这个标签页保持在前台。

## 书签工具

打开[安装页面](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html)，显示书签栏（<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>，Mac 上为 <kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>），把 **🧹 Claude Uploads Cleaner** 按钮拖到书签栏上。之后在 claude.ai 页面点击它即可。无需安装，Firefox 也能用。

## Claude Code 技能

你需要 **Claude Code**（在 [Claude 桌面应用](https://claude.ai/download) 的 *Code* 标签页中，或在终端中），以及**一个 Claude 可以使用、且已登录 claude.ai 的浏览器**：桌面应用的内置浏览器或 Claude in Chrome。登录由你自己完成，Uploads Cleaner 从不输入密码。

在 Claude Code 中输入：

```
/plugin marketplace add 0lympedegouges/Claude-uploads-cleaner
/plugin install uploads-cleaner@uploads-cleaner
```

然后对 Claude 说 **uploads cleaner** 或“清理我上传的文件”。第一次使用时，它会问你三个简单的问题（受保护的项目、受保护的词、最短保留时间），然后开始分析、打开报告并等待你的决定。

## 你的数据归你所有

- Uploads Cleaner 写下的所有内容（设置、回答、报告）都保存在**你的电脑上**：技能版保存在你个人文件夹里的 `.uploads-cleaner` 文件夹中，扩展和书签工具保存在你的浏览器中（面板中有一个按钮可以清除）。不会发送到任何地方。
- 它像你一样通过普通网页使用 claude.ai。没有隐藏的 API，也不需要密码。
- **请注意：** 删除上传的文件**不会**清除 Claude 已在对话中从中提取的文字。如需一并清除，请删除该对话本身。
- **询问**一个对话会在其中新增一条消息，并消耗少量 Claude 额度。开始前总会告诉你要询问多少个对话。

## 状态：测试版

它已在真实账户上运行过（2026 年 12 月测试），但它操作的是 claude.ai 的网页，而网页随时可能变化。请先**分析**，查看列表，如发现异常请在 [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues) 中反馈。

## 局限

- **只要有疑问，就保留。** claude.ai 不显示文件属于哪个对话，所以会读取所有内容；无法定位的文件、没有名称的缩略图或不明确的回答，都会让文件被保留或标为“存疑”。
- **在任何地方都找不到的文件**（对话已删除）默认会被删除，前提是所有项目和对话都已完整读取。你也可以选择“存疑”或“保留”。
- **读取免费，询问会消耗少量额度**（每个含文件的位置一条消息，回答会被记住）。大账户的首次分析需要一些时间，之后会更快。
- **测试版：** claude.ai 页面可能变化；普通对话的读取尚未在大账户上测试；读取目前只识别英文和法文界面的 claude.ai（其他语言：文件会标为“存疑”）；仅限电脑，读取期间请保持标签页可见。

## 许可证

[MIT](LICENSE)

*Claude Uploads Cleaner 是由一位 Claude 用户创建的独立非官方项目，与 Anthropic 无关联，也未获得 Anthropic 的认可或支持。“Claude”和“Anthropic”是 Anthropic, PBC 的商标。*
