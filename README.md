# TOEFL Practice

用于练习 ETS 公开托福 iBT 试题的标准化刷题工具。用浏览器打开，在本地完成阅读、听力、写作和口语练习。

ETS が公開している TOEFL iBT の練習問題を、標準的な出題形式に沿って解ける学習ツールです。ブラウザで読む・聞く・書く・話すの4技能を練習できます。

[下载 / ダウンロード](https://github.com/N314NNN/TOEFL-Practice/releases/latest)

| 界面 / 表示言語 | 离线包 / 配布版 | 源码 / ソース版 |
| --- | --- | --- |
| 中文 | `TOEFL-Practice.html` | `index.html` |
| 日本語 | `TOEFL-Practice-ja.html` | `index-ja.html` |

## 中文

下载 `TOEFL-Practice-v1.1.zip`，解压后按上表打开对应的 HTML 文件。试题保留英文。

- 阅读支持在文章里补词、对照原文答题和提交后核对答案。
- 听力可播放本地录音。示例卷使用设备上的英语语音朗读。
- 写作支持点选或拖动词块组句、邮件与学术讨论计时、统计词数、导出作文。
- 口语支持录音、回放和下载。首次录音需授权麦克风。
- 错题和练习记录保存在当前浏览器中。清除浏览器数据可能会删除记录。

公开版附一套原创示例，共 24 题，覆盖 12 种题型。客观题按答案核对，作文与口语供自行复盘。练习结果不换算为 TOEFL 成绩。

### 使用自己的题库

公开版不含 ETS 原题、答案、PDF 或音视频。请自行从 [ETS 官网](https://www.ets.org/toefl/test-takers/ibt/prepare.html) 获取有权使用的材料。将题目整理为与 `bank.js` 中对象结构相同的 JSON，去掉开头的 `const bank =` 和结尾的分号。音视频和 PDF 路径相对于 JSON 文件所在目录。原始 PDF 需要先整理成结构化数据。使用浏览器支持的音频格式，例如 MP3。

用 Python 3.9 或更高版本在源码目录运行下面的命令。自用网页应保存在仓库外。网页会引用本地音视频和 PDF，移动这些材料后需重新生成。

## 日本語

`TOEFL-Practice-v1.1.zip` を展開して、`TOEFL-Practice-ja.html` をダブルクリックしてください。ソースコードから使う場合は `index-ja.html` を開きます。操作画面は日本語、問題は英語です。

- リーディングでは単語の穴埋めや、本文を見ながら解く選択問題に取り組めます。
- リスニングでは手元の録音を再生できます。サンプル問題は端末の英語音声で読み上げます。
- ライティングでは語句の並べ替え、メール作成、ディスカッションを練習できます。タイマー、語数表示、答案の保存に対応しています。
- スピーキングでは自分の回答を録音、再生、ダウンロードできます。初回はマイクの使用許可が必要です。
- 間違えた問題と練習履歴はブラウザに保存されます。ブラウザのデータを消去すると、履歴が失われることがあります。

公開版には12形式、全24問のオリジナル問題を収録しています。正解が決まっている問題は自動で答え合わせができます。作文と録音は自分で振り返るためのもので、公式スコアへの換算は行いません。

### 手元の問題を使う

ETS の問題・解答・PDF・音声・動画は配布物に含まれません。[ETS 公式サイト](https://www.ets.org/toefl/test-takers/ibt/prepare.html) などから利用できる教材を入手し、`bank.js` のオブジェクトと同じ構造の JSON に整形してください。先頭の `const bank =` と末尾のセミコロンは不要です。音声、動画、PDF は JSON ファイルからの相対パスで指定します。PDF の直接読み込みには対応していません。音声は MP3 などブラウザが再生できる形式で用意してください。

Python 3.9 以上でソースコードのディレクトリから以下を実行し、個人用 HTML をリポジトリの外に保存してください。参照先のファイルを移動した場合は再生成してください。

```sh
python3 build.py --bank ../practice/questions.json --out ../practice/practice.html
python3 build.py --lang ja --bank ../practice/questions.json --out ../practice/practice-ja.html
```

## 构建与测试 / ビルドとテスト

```sh
python3 build.py
python3 build.py --lang ja
node test.cjs
```

使用 Python 标准库打包，测试需要 Node.js 18 或以上版本。运行网页无需安装这些工具。

ビルドには Python 標準ライブラリ、テストには Node.js 18 以上を使用します。ブラウザでの利用にはどちらも不要です。

## 声明 / 補足

独立开发的练习工具，与 ETS 无隶属关系，未经 ETS 认证或背书。TOEFL 和 TOEFL iBT 是 ETS 的商标。

本ツールは独立して開発された非公式の学習ツールです。ETS の提供・認定・推奨を受けたものではありません。TOEFL および TOEFL iBT は ETS の商標です。

Latin Modern © B. Jackowski and J.M. Nowacki. [GUST Font License](https://www.gust.org.pl/projects/e-foundry/licenses). See `fonts.css`.
