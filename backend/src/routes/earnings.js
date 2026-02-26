const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// 報酬一覧・残高（ワーカーのみ）
router.get('/', authenticate, requireRole('WORKER'), async (req, res, next) => {
  try {
    const earnings = await prisma.earning.findMany({
      where: { workerId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        task: { select: { id: true, title: true } },
      },
    });

    // 残高計算（出金可能なもの）
    const balance = earnings
      .filter((e) => e.status === 'AVAILABLE')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalEarned = earnings
      .filter((e) => e.status !== 'PENDING')
      .reduce((sum, e) => sum + e.amount, 0);

    res.json({ earnings, balance, totalEarned });
  } catch (err) {
    next(err);
  }
});

// 出金申請
router.post('/payout', authenticate, requireRole('WORKER'), async (req, res, next) => {
  try {
    const availableEarnings = await prisma.earning.findMany({
      where: {
        workerId: req.user.id,
        status: 'AVAILABLE',
      },
    });

    if (availableEarnings.length === 0) {
      return res.status(400).json({ error: { message: '出金可能な報酬がありません' } });
    }

    const totalAmount = availableEarnings.reduce((sum, e) => sum + e.amount, 0);

    if (totalAmount < 1000) {
      return res.status(400).json({
        error: { message: `出金には最低1,000円必要です（現在：¥${totalAmount.toLocaleString()}）` },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    // Stripe Connect が設定されている場合は振込処理
    // MVP ではステータス更新のみ
    await prisma.earning.updateMany({
      where: {
        workerId: req.user.id,
        status: 'AVAILABLE',
      },
      data: {
        status: 'PAID_OUT',
        payoutRequestedAt: new Date(),
        paidOutAt: new Date(),
      },
    });

    res.json({
      success: true,
      amount: totalAmount,
      message: `¥${totalAmount.toLocaleString()}の出金申請を受け付けました。3〜5営業日でお振込みします。`,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
