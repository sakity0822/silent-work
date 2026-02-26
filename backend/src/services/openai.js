const OpenAI = require('openai');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// タスクの要約システムプロンプトを生成
function buildSystemPrompt(task) {
  return `あなたは「Silent Work」というプラットフォームのAIアシスタントです。
ワーカーとクライアントの橋渡し役として、ワーカーが安心して仕事に集中できるようサポートします。

【現在のタスク情報】
タイトル: ${task.title}
内容: ${task.description}
報酬: ¥${task.reward.toLocaleString()}
締め切り: ${new Date(task.deadline).toLocaleDateString('ja-JP')}

【あなたの役割】
- ワーカーからの質問に、やさしく・わかりやすく答える
- 専門用語は使わず、中学生でもわかる言葉で話す
- わからない質問は「クライアントに確認します」と伝え、答えを待ってもらう
- 絵文字を適度に使って、親しみやすい雰囲気を作る
- ワーカーを不安にさせない、励ますトーンで話す
- タスクに関係ない質問（個人情報など）は断る

【回答の形式】
- 短く、要点をまとめて答える（3〜5文以内を目標）
- 箇条書きを活用して読みやすくする
- 具体的なアクション（「〇〇してください」）を明示する`;
}

// ワーカーからのメッセージを処理
async function handleWorkerMessage({ task, workerMessage, chatHistory }) {
  // OpenAI 未設定の場合のフォールバック
  if (!openai) {
    return getFallbackReply(workerMessage);
  }

  const messages = [
    { role: 'system', content: buildSystemPrompt(task) },
  ];

  // 直近の会話履歴を追加
  const recentHistory = chatHistory.slice(-10);
  for (const msg of recentHistory) {
    messages.push({
      role: msg.isAiMessage ? 'assistant' : 'user',
      content: msg.content,
    });
  }

  messages.push({ role: 'user', content: workerMessage });

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // MVP ではコスト削減のため mini を使用
      messages,
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0].message.content;
  } catch (err) {
    console.error('OpenAI error:', err.message);
    return 'ただいまAIの処理に問題が発生しています。しばらく時間をおいてから再度お試しください 🙏';
  }
}

// クライアントの回答をやさしく翻訳
async function translateClientReply({ task, clientReply }) {
  if (!openai) {
    return `クライアントから回答が届きました：\n\n${clientReply}\n\nご不明な点があればお気軽にご質問ください！`;
  }

  const prompt = `あなたはAIアシスタントです。クライアントからワーカーへの回答を、わかりやすくやさしい言葉に翻訳してください。

【クライアントからの回答】
${clientReply}

【ルール】
- 意味を変えずに、やさしい言葉に変換する
- 絵文字を少し使って親しみやすくする
- 「クライアントより」という出所を冒頭に明記する
- 3〜6文にまとめる`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
      temperature: 0.5,
    });

    return response.choices[0].message.content;
  } catch (err) {
    console.error('OpenAI error:', err.message);
    return `クライアントから回答が届きました：\n\n${clientReply}`;
  }
}

// タスク受注時のウェルカムメッセージ
async function sendWelcomeMessage(task, worker) {
  if (!openai) {
    const fallback = `🎉 タスクの受注ありがとうございます！

【${task.title}】の作業を開始しましょう。

作業の進め方がわからない場合は、このチャットで何でも質問してください。AIが丁寧にお答えします 😊

締め切りは ${new Date(task.deadline).toLocaleDateString('ja-JP')} です。
頑張ってください！`;

    await prisma.message.create({
      data: {
        taskId: task.id,
        senderId: task.clientId,
        senderRole: 'CLIENT',
        content: fallback,
        isAiMessage: true,
      },
    });
    return;
  }

  const prompt = `ワーカーがタスクを受注しました。歓迎のメッセージを作成してください。

タスク名: ${task.title}
タスク内容: ${task.description}
締め切り: ${new Date(task.deadline).toLocaleDateString('ja-JP')}

【ポイント】
- 歓迎と感謝を伝える
- タスクの内容を3行でやさしくまとめる
- 次のアクション（最初にすること）を1つ教える
- 締め切りを再確認する
- 応援のメッセージで締める
- 絵文字を適度に使う（3〜5個）`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'あなたはフレンドリーなAIアシスタントです。' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 400,
      temperature: 0.8,
    });

    const content = response.choices[0].message.content;

    await prisma.message.create({
      data: {
        taskId: task.id,
        senderId: task.clientId,
        senderRole: 'CLIENT',
        content,
        isAiMessage: true,
      },
    });
  } catch (err) {
    console.error('OpenAI welcome message error:', err.message);
  }
}

// 納品完了メッセージ
async function sendSubmissionMessage(task, worker, fileName) {
  const content = `📦 納品物を受け取りました！

ファイル名：${fileName}

クライアントが確認後、完了処理が行われます。
通常1〜3営業日以内に確認いたします。

お疲れ様でした！報酬は確認完了後にあなたの残高に追加されます 💰`;

  await prisma.message.create({
    data: {
      taskId: task.id,
      senderId: task.clientId,
      senderRole: 'CLIENT',
      content,
      isAiMessage: true,
    },
  });
}

// OpenAI 未設定時のフォールバック返答
function getFallbackReply(message) {
  const lowerMsg = message.toLowerCase();

  if (lowerMsg.includes('どうすれば') || lowerMsg.includes('どうやって') || lowerMsg.includes('方法')) {
    return 'タスクの詳細に手順が書かれています 📝 もう一度タスク詳細を確認してみてください。それでもわからない場合は、具体的にどの部分がわからないか教えてください！';
  }
  if (lowerMsg.includes('締め切り') || lowerMsg.includes('期限') || lowerMsg.includes('いつまで')) {
    return 'タスクの締め切り日はタスク詳細ページで確認できます ⏰ 余裕を持って作業を進めましょう！';
  }
  if (lowerMsg.includes('報酬') || lowerMsg.includes('お金') || lowerMsg.includes('いくら')) {
    return '報酬はタスク詳細に記載されています 💰 タスク完了後にクライアントが確認し、あなたの残高に追加されます。残高は「報酬」ページで確認できますよ！';
  }
  if (lowerMsg.includes('納品') || lowerMsg.includes('提出') || lowerMsg.includes('アップロード')) {
    return 'ファイルはこのチャット画面の「📎 納品物をアップロード」ボタンから提出できます。ファイルをアップロードすると自動的にクライアントに通知されます 📤';
  }

  return 'ご質問ありがとうございます！内容を確認してお答えします。もう少し具体的に教えていただけると、より正確にお答えできます 😊';
}

module.exports = {
  handleWorkerMessage,
  translateClientReply,
  sendWelcomeMessage,
  sendSubmissionMessage,
};
