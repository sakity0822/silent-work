const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

let stripe;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
}

// タスク支払い用 PaymentIntent 作成（クライアントのみ）
router.post('/create-payment-intent/:taskId', authenticate, requireRole('CLIENT'), async (req, res, next) => {
  try {
    if (!stripe) {
      // MVP: Stripe未設定でもタスクをOPEN状態にする
      return res.json({ clientSecret: null, message: '開発モード：Stripe未設定' });
    }

    const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });

    if (!task || task.clientId !== req.user.id) {
      return res.status(404).json({ error: { message: 'タスクが見つかりません' } });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: task.reward * 100, // 円 → センチ
      currency: 'jpy',
      metadata: {
        taskId: task.id,
        clientId: req.user.id,
      },
    });

    await prisma.task.update({
      where: { id: task.id },
      data: { stripePaymentIntentId: paymentIntent.id },
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    next(err);
  }
});

// Stripe Webhook
router.post('/webhook', async (req, res, next) => {
  if (!stripe) return res.json({ received: true });

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const taskId = paymentIntent.metadata.taskId;

    if (taskId) {
      await prisma.task.update({
        where: { id: taskId },
        data: { status: 'OPEN' },
      });
    }
  }

  res.json({ received: true });
});

module.exports = router;
