# Privacy

The extension reads the caption tracks and playback position exposed by the YouTube page. Video and audio play in YouTube's player.

## Data on your device

The extension stores imported subtitles, line corrections, glossary edits, playback settings and vocabulary cards in the current browser's local extension storage. A word card can contain the word or phrase, the meaning you saved, the subtitle sentence, the video's title and ID, and the playback time. Subtitle, CSV and Anki downloads are generated locally.

## What leaves the browser during a lookup

- **Local dictionary** is the default for new installations. The technology glossary and the bundled ECDICT data are searched on the device. If an entry is missing, choosing the online lookup button sends that term.
- **Online dictionary** mode sends the word or phrase and any spelling variants used for lookup to dictionaryapi.dev. Responses can be cached locally.
- **AI lookup** uses the provider and API key you configure. Hovering sends the term. Opening a detailed lookup sends the term and its subtitle sentence, including your corrections. The provider address, key and lookup cache are stored in the extension. The key is sent to the configured provider with its requests. An unsuccessful AI lookup can fall back to the online English dictionary.

When the technology glossary contains a term, all three modes use that local entry.

---

## 中文说明

扩展从 YouTube 播放页读取可用字幕轨和播放位置。音视频由 YouTube 播放器播放。

### 本机数据

导入的字幕、逐句校正、术语表、播放设置和生词卡保存在当前浏览器的扩展本地存储中。生词卡可以包含词或词组、自填释义、字幕原句、视频标题和 ID，以及播放时间点。字幕、CSV 和 Anki 文件均在本机生成。

### 查词时发送的数据

- **本地词典**是新安装的默认方式。科技术语表和随包附带的 ECDICT 词库都在本机查询。未收录时，主动点「查在线词典」会发送该词或词组。
- **在线词典**模式会把词或词组及查询所需的词形变化发送给 dictionaryapi.dev。查词结果可在本机缓存。
- **AI 查词**使用你配置的服务商和 API Key。悬停发送词语，详细查词发送词语和所在字幕句，包括已校正的文字。服务地址、密钥和查询缓存存于扩展本地存储，密钥随请求发往所选服务。AI 查询失败时可回退到在线英英词典。

科技术语表命中时，三种模式均使用本地词条。
