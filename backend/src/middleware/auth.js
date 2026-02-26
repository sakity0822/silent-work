const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: { message: '認証が必要です' } });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true, role: true, ndaAccepted: true },
    });

    if (!user) {
      return res.status(401).json({ error: { message: 'ユーザーが見つかりません' } });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: { message: 'トークンが無効です' } });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: { message: 'セッションが期限切れです。再ログインしてください' } });
    }
    next(err);
  }
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: { message: 'この操作の権限がありません' } });
    }
    next();
  };
};

const requireNda = (req, res, next) => {
  if (!req.user.ndaAccepted) {
    return res.status(403).json({ error: { message: 'NDAへの同意が必要です' } });
  }
  next();
};

module.exports = { authenticate, requireRole, requireNda };
