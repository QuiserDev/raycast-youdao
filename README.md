# Raycast 有道翻译

在 macOS 的 Raycast 主搜索框连续输入 `yd hello`，无需回车提交。`yd` 后的空格进入翻译模式，输入停顿 350 毫秒后自动查询。灵感来自 Wox 的关键词查词体验。

```text
←  hello
   你好                    英 [həˈləʊ]   美 [həˈloʊ]
   基本释义
   int. 喂；你好
   网络释义
   问好；打招呼             Say Hello
```

以上为示意。音标、词性和网络释义按有道实际返回内容展示。输入含汉字时译为英文，否则译为简体中文。

## 安装

需要 macOS、[Raycast](https://www.raycast.com/) 和 [Node.js](https://nodejs.org/)（推荐 24 LTS）。从本仓库下载并解压源码，在项目根目录运行：

```sh
npm ci
npm run dev
```

看到构建成功后，在 Raycast 中搜索 **Youdao Translate**，确认能找到命令后可在终端按 `Ctrl+C` 停止监听。无需常驻服务。此插件未上架 Raycast Store。

## 首次配置

1. 选中 **Youdao Translate**，按 `⌘ K` → **Configure Command** → **Set Alias**，输入 `yd` 并保存。也可在 Settings → Shortcuts 设置[命令别名](https://manual.raycast.com/command-aliases-and-hotkeys)。如果 `yd` 已被占用，请先处理冲突。
2. 登录[有道智云](https://ai.youdao.com/console/)，创建应用并关联[文本翻译 API](https://ai.youdao.com/DOCSIRMA/html/trans/api/wbfy/index.html)。在应用详情获取应用 ID 和应用密钥。
3. 唤起 Raycast，输入 `yd` 后按空格。在首次配置提示上按回车，在 Raycast 扩展设置中填写 `AppKey`（应用 ID）和 `AppSecret`（应用密钥）。重新进入命令即可查词。

如果 `yd hello` 仍停留在普通搜索，先确认能搜到完整命令名，再检查 **Alias**，而不是 Hotkey。请逐键输入 `yd` 和空格，不要把整段指令一次粘贴进主搜索。

## 使用

| 操作 | 效果 |
| --- | --- |
| `yd hello` / `yd 今天天气怎么样` | 查词或整句翻译 |
| `↑` / `↓` | 选择译文、基本释义或网络释义 |
| `Enter` | 复制选中内容并关闭 Raycast |
| `⌘ S` / `⌘ ⇧ S` | 朗读英文单词，美式 Samantha / 英式 Daniel，使用 macOS 系统语音 |
| `⌘ K` | 查看操作或修改密钥 |
| `Esc` | 返回上一级 |

## 隐私与费用

密钥通过 Raycast 偏好设置读取，应用密钥用于本地签名。查询文本、应用 ID 和签名等请求参数直接提交到有道智云。输入过程中每次停顿都可能产生一次计费请求，包括尚未完成的句子。请勿输入敏感信息，注意账户用量，不要把密钥写进源码或贴到 Issue。

## 开发

```sh
npm test                         # 离线测试，不需要真实密钥
npm run build                    # 类型检查并构建到 dist/
npx ray bundle -o Youdao.rayext   # 生成扩展归档
```

[MIT License](LICENSE) · 非有道或 Raycast 官方项目。
