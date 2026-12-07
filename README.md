# YouTube Study Panel for English Listening

Practise with the video you want to understand. Listen once with captions hidden, replay a line, then save an unfamiliar word with the meaning it has in that sentence. The extension runs in Chrome and Edge. Its interface is in Simplified Chinese and its bundled dictionary is English–Chinese.

Thanks to **Jake-gong**, who built YouTube Study Panel. This edition is based on **v1.0.8**. The original project provides the scrolling transcript, timestamp navigation, sentence and A–B loops, speed controls, dictionary integrations, and vocabulary exports. [Original project](https://github.com/Jake-gong/youtube-study-panel) · [Exact source revision used](https://github.com/Jake-gong/youtube-study-panel/tree/bbd31df05f730dd938fa4dbabdeadc88c6c3d41d)

## What changed

| Area | Changes in this edition |
| --- | --- |
| English caption tracks | The panel checks the video, language, translation target and track type before displaying captions. It prefers a creator-provided English track, then English auto-captions. Machine translations are labelled with their source and target languages. |
| Import and correction | Import an English UTF-8 SRT or WebVTT file from **更多**. Click **✎** on a line to correct its text. Timings are preserved, and corrections reappear when you return to that video and track. |
| Listening without captions | Press **E** to hide the transcript text, the study overlay and YouTube's own closed captions together. The timestamps remain available for replay. |
| Word and phrase lookup | Click a word or drag across a phrase such as *data center*. New installs use the bundled 30,000-entry English–Chinese dictionary. An editable glossary adds 16 technology terms. When a local lookup misses, you can enter your own meaning or explicitly request an online lookup. |
| Vocabulary review | Edit the meaning before saving. Each word card keeps that meaning, the original sentence and a timestamped video link. Use **生词本 → 自测释义** to recall the meaning before revealing it, or export the cards to CSV or Anki. |
| Sidebar space | In **1.0.10**, the cue count sits beside the track selector. Hover over the selector for the full source and correction count. This leaves more room for the scrolling transcript. |

The caption, lookup and review changes were introduced in this edition's **1.0.9** release. The compact sidebar followed in **1.0.10**.

## Install and try it

1. Choose **Code → Download ZIP** on GitHub and extract it, or clone the repository.
2. Open `chrome://extensions/` or `edge://extensions/`, enable **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`.
3. Open or refresh a YouTube video. Click **Study** in the player's lower-left controls. Press **E** to listen, press it again to check a line, and click the timestamp to replay it.

Captions come from the video's available tracks or a file you import. Track labels identify the source. You can correct a name or technical term when the supplied text differs from what you hear.

## Data and credits

Captions you import, your corrections and your vocabulary notebook are stored in the extension on your device. Online dictionary lookup sends the lookup term. If you configure an AI provider and open a detailed lookup, it receives the term and its subtitle sentence. [Privacy details](PRIVACY.md)

The extension retains **Jake-gong's MIT copyright and license notice**. The bundled English–Chinese dictionary is the ECDICT subset distributed with the original extension. Thanks to **skywind3000** and the ECDICT contributors. The ECDICT license credits **Linwei**. [Extension license](LICENSE) · [ECDICT project](https://github.com/skywind3000/ECDICT) · [Included ECDICT license](licenses/ECDICT-LICENSE.txt)

---

## 中文说明

这款 Chrome / Edge 扩展可以用你想听懂的 YouTube 视频练英语。先盲听，再按句回放，把生词连同它在这句话里的意思一起记下来。界面为简体中文，内置英汉词典。

感谢 **Jake-gong** 开发 YouTube Study Panel。本版基于原项目 **v1.0.8**。滚动字幕、时间戳跳转、单句和 A–B 循环、调速、词典接入、生词导出均来自原项目。[原项目](https://github.com/Jake-gong/youtube-study-panel) · [本版所用的上游代码](https://github.com/Jake-gong/youtube-study-panel/tree/bbd31df05f730dd938fa4dbabdeadc88c6c3d41d)

### 本版改了什么

| 功能 | 具体改动 |
| --- | --- |
| 英文字幕轨 | 显示前核对视频、语言、翻译目标和轨道类型。优先选创作者提供的英文轨，其次是英文自动字幕。机器翻译轨会显示原语言和目标语言。 |
| 导入与校正 | 在「更多」中导入 UTF-8 编码的英文 SRT 或 WebVTT。点某句旁的 **✎** 可修改文字，保留原时间码。下次打开同一视频和字幕轨时会恢复校正。 |
| 盲听 | 按 **E** 同时隐藏侧栏字幕文字、画面叠加字幕和 YouTube 自带的 CC 字幕，时间戳仍可用于回听。 |
| 单词和词组查询 | 点单词或拖选 *data center* 这样的词组即可查义。新安装默认使用随包附带的 3 万词英汉词典，另有 16 个可编辑的科技术语。遇到未收录的词，可自填释义或主动联网查询。 |
| 生词复习 | 收藏前可改写「本句释义」。词卡保留释义、原句和回听链接。在「生词本 → 自测释义」中先回忆再揭晓，也可导出到 CSV 或 Anki。 |
| 侧栏空间 | **1.0.10** 把句数移到字幕选择框旁，悬停可看完整来源和已校正句数，让滚动字幕获得更多空间。 |

字幕、查词和复习方面的改动加入本版 **1.0.9**，紧凑侧栏加入 **1.0.10**。

### 安装与使用

1. 在 GitHub 选择 **Code → Download ZIP** 并解压，也可克隆仓库。
2. 打开 `chrome://extensions/` 或 `edge://extensions/`，开启「开发者模式」，选择「加载已解压的扩展程序」，指向含 `manifest.json` 的文件夹。
3. 打开或刷新 YouTube 视频，点播放器左下角的 **Study**。按 **E** 盲听，再按一次核对，点时间戳回听。

字幕来自视频可用的字幕轨或你导入的文件。轨道标签说明来源。听到人名、术语与字幕不符时，可以逐句校正。

### 数据与致谢

导入字幕、校正和生词本都保存在本机扩展存储中。在线词典会收到查询的词或词组。启用 AI 服务并打开详细查词时，所选服务会收到词语及所在的字幕句。[隐私说明](PRIVACY.md#中文说明)

本版保留 **Jake-gong 的 MIT 版权和许可声明**。随包英汉词典沿用原扩展附带的 ECDICT 子集，感谢 **skywind3000** 和 ECDICT 的贡献者，其许可证署名为 **Linwei**。[扩展许可证](LICENSE) · [ECDICT 原项目](https://github.com/skywind3000/ECDICT) · [随包词典许可证](licenses/ECDICT-LICENSE.txt)
