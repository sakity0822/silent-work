const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const aiService = require('../services/claude');

const router = express.Router();
const prisma = new PrismaClient();

// チャット履歴取得
router.get('/:taskId', authenticate, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });

    if (!task) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }

    // アクセス権確認
    const hasAccess =
      task.clientId === req.user.id ||
      task.workerId === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({ error: { message: 'このチャットにアクセスできません' } });
    }

    const messages = await prisma.message.findMany({
      where: { taskId: req.params.taskId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

// メッセージ送信（ワーカー → AI → 必要に応じてクライアントへ）
router.post(
  '/:taskId',
  authenticate,
  [body('content').notEmpty().withMessage('メッセージを入力してください')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: { message: errors.array()[0].msg } });
      }

      const { content } = req.body;
      const { taskId } = req.params;

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          client: { select: { id: true, name: true } },
          worker: { select: { id: true, name: true } },
        },
      });

      if (!task) {
        return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
      }

      const hasAccess = task.clientId === req.user.id || task.workerId === req.user.id;
      if (!hasAccess) {
        return res.status(403).json({ error: { message: 'このチャットにアクセスできません' } });
      }

      // ユーザーメッセージを保存
      const userMessage = await prisma.message.create({
        data: {
          taskId,
          senderId: req.user.id,
          senderRole: req.user.role,
          content,
          isAiMessage: false,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });

      let aiMessage = null;

      // ワーカーからのメッセージのみ AI が処理
      if (req.user.role === 'WORKER') {
        // チャット履歴を取得
        const history = await prisma.message.findMany({
          where: { taskId },
          orderBy: { createdAt: 'asc' },
          take: 20, // 直近20件
        });

        // AI 返答を生成
        const aiReply = await aiService.handleWorkerMessage({
          task,
          workerMessage: content,
          chatHistory: history,
        });

        aiMessage = await prisma.message.create({
          data: {
            taskId,
            senderId: task.clientId, // AI はクライアント代理として送信
            senderRole: 'CLIENT',
            content: aiReply,
            isAiMessage: true,
          },
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
        });
      }

      res.json({
        message: userMessage,
        aiMessage,
      });
    } catch (err) {
      next(err);
    }
  }
);

// クライアントがワーカーへ返答（AI 経由で翻訳して送信）
router.post(
  '/:taskId/client-reply',
  authenticate,
  [body('content').notEmpty()],
  async (req, res, next) => {
    try {
      const { content } = req.body;
      const { taskId } = req.params;

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          client: { select: { id: true, name: true } },
          worker: { select: { id: true, name: true } },
        },
      });

      if (!task || task.clientId !== req.user.id) {
        return res.status(403).json({ error: { message: 'アクセスできません' } });
      }

      // AI がクライアントの回答をやさしく翻訳
      const translatedReply = await aiService.translateClientReply({
        task,
        clientReply: content,
      });

      const aiMessage = await prisma.message.create({
        data: {
          taskId,
          senderId: req.user.id,
          senderRole: 'CLIENT',
          content: translatedReply,
          isAiMessage: true,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });

      res.json({ message: aiMessage });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
