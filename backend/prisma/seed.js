const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // デモ用クライアント
  const clientPassword = await bcrypt.hash('password123', 10);
  const client = await prisma.user.upsert({
    where: { email: 'client@example.com' },
    update: {},
    create: {
      email: 'client@example.com',
      passwordHash: clientPassword,
      name: 'テスト企業',
      role: 'CLIENT',
      ndaAccepted: true,
    },
  });

  // デモ用ワーカー
  const workerPassword = await bcrypt.hash('password123', 10);
  const worker = await prisma.user.upsert({
    where: { email: 'worker@example.com' },
    update: {},
    create: {
      email: 'worker@example.com',
      passwordHash: workerPassword,
      name: 'ワーカーA',
      role: 'WORKER',
      ndaAccepted: true,
    },
  });

  // デモ用タスク
  const tasks = [
    {
      title: '商品説明文の作成（5件）',
      description:
        'ECサイトに掲載する商品の説明文を5件作成してください。\n\n【条件】\n- 各商品200文字以上\n- キーワードを自然に含める\n- 丁寧で読みやすい文体\n\n【提供資料】\n商品名・特徴・キーワードはチャットでお伝えします。\n\n初めての方も大歓迎です。わからないことはAIに質問してください。',
      reward: 3000,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      clientId: client.id,
    },
    {
      title: 'データ入力（Excelへの転記）',
      description:
        'PDFに記載されている情報をExcelに転記する作業です。\n\n【作業内容】\n- 提供PDFから氏名・住所・電話番号を抽出\n- 指定のExcelフォーマットに入力\n- 件数：約100件\n\n【注意事項】\n- 個人情報が含まれるため、NDA同意が必要です\n- 作業中の画面録画はしないでください',
      reward: 5000,
      deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      clientId: client.id,
    },
    {
      title: 'SNS投稿文作成（Instagram用・10件）',
      description:
        'カフェのInstagram投稿用テキストを10件作成してください。\n\n【テーマ】\n- 季節のドリンク紹介\n- 店内の雰囲気\n- スタッフおすすめメニュー\n\n【文字数】\n各投稿150〜200文字\nハッシュタグ5〜8個付き\n\n写真の雰囲気等はチャットで共有します。',
      reward: 4000,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      clientId: client.id,
    },
  ];

  for (const task of tasks) {
    await prisma.task.create({ data: task });
  }

  console.log(`Created client: ${client.email}`);
  console.log(`Created worker: ${worker.email}`);
  console.log(`Created ${tasks.length} tasks`);
  console.log('Done!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
