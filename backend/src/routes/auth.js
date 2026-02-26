const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// バリデーション
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('有効なメールアドレスを入力してください'),
  body('password').isLength({ min: 8 }).withMessage('パスワードは8文字以上にしてください'),
  body('name').notEmpty().withMessage('お名前を入力してください'),
  body('role').isIn(['WORKER', 'CLIENT']).withMessage('ロールが不正です'),
];

// ユーザー登録
router.post('/register', registerValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: { message: errors.array()[0].msg } });
    }

    const { email, password, name, role } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: { message: 'このメールアドレスは既に使用されています' } });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, name, role },
      select: { id: true, email: true, name: true, role: true, ndaAccepted: true },
    });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

// ログイン
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: { message: 'メールアドレスまたはパスワードが正しくありません' } });
      }

      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: { message: 'メールアドレスまたはパスワードが正しくありません' } });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: { message: 'メールアドレスまたはパスワードが正しくありません' } });
      }

      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      });

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, token });
    } catch (err) {
      next(err);
    }
  }
);

// NDA 同意
router.post('/nda-accept', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { ndaAccepted: true },
      select: { id: true, email: true, name: true, role: true, ndaAccepted: true },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// 自分の情報取得
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
