const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');
const { getUploadMiddleware, getFileUrl } = require('../services/storage');

const router = express.Router();
const prisma = new PrismaClient();

const upload = getUploadMiddleware();

// 納品物アップロード（ワーカーのみ）
router.post('/:taskId', authenticate, requireRole('WORKER'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: { message: 'ファイルを選択してください' } });
    }

    const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });

    if (!task) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }
    if (task.workerId !== req.user.id) {
      return res.status(403).json({ error: { message: 'このタスクの担当者ではありません' } });
    }
    if (task.status !== 'IN_PROGRESS') {
      return res.status(409).json({ error: { message: '作業中のタスクのみ納品できます' } });
    }

    const fileUrl = getFileUrl(req.file);

    const [submission] = await prisma.$transaction([
      prisma.submission.create({
        data: {
          taskId: task.id,
          workerId: req.user.id,
          fileUrl,
          fileName: req.file.originalname,
          comment: req.body.comment || null,
        },
      }),
      prisma.task.update({
        where: { id: task.id },
        data: { status: 'SUBMITTED' },
      }),
    ]);

    // AI で納品完了メッセージを自動送信
    const aiService = require('../services/openai');
    await aiService.sendSubmissionMessage(task, req.user, req.file.originalname);

    res.status(201).json({ submission });
  } catch (err) {
    next(err);
  }
});

// 納品物一覧（タスクに紐づく）
router.get('/:taskId', authenticate, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });

    if (!task) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }

    const hasAccess = task.clientId === req.user.id || task.workerId === req.user.id;
    if (!hasAccess) {
      return res.status(403).json({ error: { message: 'アクセスできません' } });
    }

    const submissions = await prisma.submission.findMany({
      where: { taskId: req.params.taskId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ submissions });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
