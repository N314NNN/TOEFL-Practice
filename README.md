# TOEFL Practice

用于练习 ETS 公开托福 iBT 题型的标准化刷题工具。自带一套原创英文模拟卷，支持中文和日文界面。

ETS が公開している TOEFL iBT の出題形式に沿って、4技能を練習できる学習ツールです。英語のオリジナル模試を1回分収録し、日本語と中国語に対応しています。

[完整离线包 / 一括ダウンロード](https://github.com/N314NNN/TOEFL-Practice/releases/download/v1.2/TOEFL-Practice-v1.2.zip)

| 界面 / 表示言語 | 直接下载 / ダウンロード | 试卷 / 問題冊子 | 题库 / 問題データ |
| --- | --- | --- | --- |
| 中文 | [TOEFL-Practice.html](https://github.com/N314NNN/TOEFL-Practice/releases/download/v1.2/TOEFL-Practice.html) | [Markdown](practice.zh-CN.md) | [JSON](practice.zh-CN.json) |
| 日本語 | [TOEFL-Practice-ja.html](https://github.com/N314NNN/TOEFL-Practice/releases/download/v1.2/TOEFL-Practice-ja.html) | [Markdown](practice.ja.md) | [JSON](practice.ja.json) |

## 中文

下载上表中的 HTML 文件，在浏览器中打开，选择 **Practice Test 1** 或单独练习某一科。题目已内置，无需安装、登录或另外整理题库。也可以直接在 GitHub 阅读 Markdown 试卷，展开答案自行核对。

| 科目 | 题数 | 练习内容 |
| --- | ---: | --- |
| 阅读 | 40 | 补全单词、日常阅读、学术阅读 |
| 听力 | 34 | 听句选答、对话、通知、学术讲座 |
| 写作 | 12 | 组句、邮件、学术讨论 |
| 口语 | 11 | 听后复述、访谈 |

共 97 题，分为 12 种题型。84 道客观题可自动核对，提交后可展开中文解析。邮件、学术讨论和访谈配有英文参考作答。口语支持录音、回听和下载。练习结果不换算为官方分数。

听力和口语使用设备上的英语语音朗读。若设备没有可用的英语语音，可以展开原文。首次录音须允许浏览器使用麦克风。进度、错题和录音保存在当前浏览器中，清除浏览器数据可能会删除记录。

## 日本語

表の **TOEFL-Practice-ja.html** をダウンロードしてブラウザで開きます。**Practice Test 1** から始めるか、練習したいセクションを選んでください。問題は HTML に収録されているので、インストールやログイン、教材の準備は不要です。GitHub 上で Markdown 版を読み、解答を開いて確認することもできます。

| セクション | 問題数 | 出題形式 |
| --- | ---: | --- |
| リーディング | 40 | 単語の穴埋め、日常文の読解、学術文の読解 |
| リスニング | 34 | 応答選択、会話、お知らせ、講義 |
| ライティング | 12 | 語句の並べ替え、メール作成、ディスカッション |
| スピーキング | 11 | 聞いて繰り返す、インタビュー |

12形式、全97問です。正解が決まっている84問は自動で採点し、解答を確定すると日本語の解説が読めます。メール、ディスカッション、インタビューには英語の解答例があります。自分の声を録音して聞き直したり、録音を保存したりできます。公式スコアへの換算は行いません。

音声問題には端末の英語読み上げ機能を使います。英語音声を利用できない場合はスクリプトを開けます。録音にはマイクの使用許可が必要です。進捗、間違えた問題、録音はブラウザに保存され、ブラウザのデータを消去すると失われることがあります。

## 源码 / ソースコード

源代码下载后可直接打开 `index.html` 或 `index-ja.html`。如需重新生成单文件版，使用 Python 3.9 以上版本。测试使用 Node.js 18 以上版本。

ソースコードからは `index-ja.html` または `index.html` をそのまま開けます。単一の HTML ファイルを再生成する場合は Python 3.9 以上、テストには Node.js 18 以上を使用します。

```sh
python3 build.py
python3 build.py --lang ja
node test.cjs
```

## 声明 / 補足

题目、解析和参考作答为本项目原创。未收录 ETS 官方试题、录音或答案。本项目与 ETS 无隶属关系，未经 ETS 认证或背书。

問題、解説、解答例は本プロジェクト独自のものです。ETS の公式問題、録音、解答は含みません。本ツールは ETS の提供・認定・推奨を受けたものではありません。

[ETS 官方资料 / 公式教材](https://www.ets.org/toefl/test-takers/ibt/prepare.html)

TOEFL and TOEFL iBT are trademarks of ETS. Latin Modern © B. Jackowski and J.M. Nowacki. [GUST Font License](https://www.gust.org.pl/projects/e-foundry/licenses). See `fonts.css`.
