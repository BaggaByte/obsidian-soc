import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable is missing.');
}

export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        username: String(username).toLowerCase(),
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const tokenPayload = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '15m' });

    // Optional: Log to audit logs
    try {
      await prisma.auditLog.create({
        data: {
          userId: user.username,
          action: 'LOGIN',
          reason: `User '${user.username}' logged in successfully as role '${user.role}'`,
          analystIp: req.ip || '127.0.0.1'
        }
      });
    } catch (auditErr) {
      console.warn('Failed to write audit log:', auditErr);
    }

    res.json({
      token,
      user: {
        username: user.username,
        name: user.name,
        role: user.role
      }
    });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMe = async (req: any, res: Response) => {
  res.json({ user: req.user });
};

export const refresh = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token required' });
  }
  
  try {
    const decoded: any = jwt.verify(refreshToken, JWT_SECRET);
    
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    
    const tokenPayload = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };

    const newAccessToken = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '8h' });
    const newRefreshToken = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
    
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken }
    });

    res.json({ token: newAccessToken, refreshToken: newRefreshToken });
  } catch (e) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
};
