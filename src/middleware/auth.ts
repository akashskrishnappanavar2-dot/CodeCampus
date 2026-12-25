import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  getAdminEmail,
  getEffectiveAllowedDomains,
  getOrCreateProfile,
} from '../db/repository.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: {
    id: number;
    uid: string;
    fullName: string;
    email: string;
    role: string;
    createdAt: Date;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }

  const email = (decoded.email ?? '').trim().toLowerCase();
  if (!email) {
    res.status(403).json({ error: 'A verified email address is required.' });
    return;
  }

  if (decoded.email_verified === false) {
    res.status(403).json({
      error: 'Please verify your college email address before accessing CodeCampus.',
    });
    return;
  }

  const adminEmail = getAdminEmail();
  if (email !== adminEmail) {
    const domainPolicy = await getEffectiveAllowedDomains();
    if (domainPolicy.domains.length > 0) {
      const emailDomain = email.split('@')[1] ?? '';
      if (!domainPolicy.domains.includes(emailDomain)) {
        res.status(403).json({
          error: `Only verified college email addresses (${domainPolicy.domains.map((d) => '@' + d).join(', ')}) are allowed to access CodeCampus.`,
        });
        return;
      }
    }
  }

  try {
    const profile = await getOrCreateProfile(
      decoded.uid,
      email,
      decoded.name ?? email.split('@')[0],
    );
    req.user = decoded;
    req.profile = profile;
    next();
  } catch (error) {
    console.error('Profile sync failed:', error);
    res.status(500).json({ error: 'Could not verify user account. Please try again.' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.profile) {
    res.status(401).json({ error: 'Please sign in first.' });
    return;
  }
  const email = req.profile.email.trim().toLowerCase();
  if (req.profile.role !== 'admin' || email !== getAdminEmail()) {
    res.status(403).json({
      error: 'Access denied. Only the authorized CodeCampus administrator can perform this action.',
    });
    return;
  }
  next();
};
