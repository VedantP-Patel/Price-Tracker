import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z
    .string()
    .trim()
    .max(80, 'Name must not exceed 80 characters')
    .optional()
    .or(z.literal(''))
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional()
});

export const createProductSchema = z.object({
  url: z.string().trim().url('Please provide a valid product URL'),
  targetPrice: z.number().positive('Target price must be a positive number').optional(),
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
