const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole, requireNda } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// タスク一覧（ワーカー向け：OPENなタスク）
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {};

    if (req.user.role === 'WORKER') {
      // ワーカーは自分が受注中 or オープンなタスクを見る
      if (status === 'mine') {
        where.workerId = req.user.id;
      } else {
        where.status = 'OPEN';
      }
    } else if (req.user.role === 'CLIENT') {
      // クライアントは自分のタスクのみ
      where.clientId = req.user.id;
      if (status) where.status = status;
    }

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { id: true, name: true } },
          worker: { select: { id: true, name: true } },
          _count: { select: { submissions: true, messages: true } },
        },
      }),
      prisma.task.count({ where }),
    ]);

    res.json({ tasks, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
});

// タスク詳細
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        client: { select: { id: true, name: true } },
        worker: { select: { id: true, name: true } },
        submissions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!task) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }

    // アクセス権チェック
    if (
      req.user.role === 'CLIENT' &&
      task.clientId !== req.user.id
    ) {
      return res.status(403).json({ error: { message: 'このタスクにアクセスできません' } });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
});

// タスク作成（クライアントのみ）
router.post(
  '/',
  authenticate,
  requireRole('CLIENT'),
  [
    body('title').notEmpty().withMessage('タイトルを入力してください'),
    body('description').notEmpty().withMessage('詳細を入力してください'),
    body('reward').isInt({ min: 100 }).withMessage('報酬は100円以上を設定してください'),
    body('deadline').isISO8601().withMessage('締め切り日時が不正です'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: { message: errors.array()[0].msg } });
      }

      const { title, description, reward, deadline } = req.body;

      const task = await prisma.task.create({
        data: {
          title,
          description,
          reward: Number(reward),
          deadline: new Date(deadline),
          clientId: req.user.id,
        },
        include: {
          client: { select: { id: true, name: true } },
        },
      });

      res.status(201).json({ task });
    } catch (err) {
      next(err);
    }
  }
);

// タスク受注（ワーカーのみ）
router.post('/:id/accept', authenticate, requireRole('WORKER'), requireNda, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });

    if (!task) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }
    if (task.status !== 'OPEN') {
      return res.status(409).json({ error: { message: 'このタスクはすでに受注されています' } });
    }

    const updatedTask = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        workerId: req.user.id,
        status: 'IN_PROGRESS',
      },
      include: {
        client: { select: { id: true, name: true } },
        worker: { select: { id: true, name: true } },
      },
    });

    // AI による開始メッセージを自動送信
    const aiService = require('../services/claude');
    await aiService.sendWelcomeMessage(updatedTask, req.user);

    res.json({ task: updatedTask });
  } catch (err) {
    next(err);
  }
});

// 完了処理（クライアントのみ）
router.post('/:id/complete', authenticate, requireRole('CLIENT'), async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: { earning: true },
    });

    if (!task || task.clientId !== req.user.id) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }
    if (task.status !== 'SUBMITTED') {
      return res.status(409).json({ error: { message: '納品物の確認後に完了処理ができます' } });
    }

    // トランザクションでタスク完了 & 報酬記録
    const platformFeePercent = Number(process.env.PLATFORM_FEE_PERCENT) || 10;
    const platformFee = Math.floor(task.reward * (platformFeePercent / 100));

    const [updatedTask] = await prisma.$transaction([
      prisma.task.update({
        where: { id: task.id },
        data: { status: 'COMPLETED' },
      }),
      prisma.earning.create({
        data: {
          workerId: task.workerId,
          taskId: task.id,
          amount: task.reward - platformFee,
          platformFee,
          status: 'AVAILABLE',
        },
      }),
    ]);

    res.json({ task: updatedTask });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
