import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).max(80).optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const createProductSchema = z.object({
  url: z.string().url(),
  targetPrice: z.number().positive().optional(),
  targetDropPercent: z.number().positive().max(100).optional()
});

export const updateTrackedItemSchema = z.object({
  targetPrice: z.number().positive().nullable().optional(),
  thresholdPercentDrop: z.number().positive().max(100).nullable().optional(),
  isActive: z.boolean().optional(),
  notifyEmail: z.boolean().optional(),
  notifyPush: z.boolean().optional()
});

export const userSettingsSchema = z.object({
  emailNotify: z.boolean(),
  pushNotify: z.boolean()
});
