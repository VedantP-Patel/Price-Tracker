import { z } from 'zod';
import { isPrivateOrLocalHost } from './platform';

const optionalNullablePositiveNumber = z
  .number()
  .positive('Value must be greater than 0')
  .nullable()
  .optional();

export const signupSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z
    .string()
    .trim()
    .max(80, 'Name must not exceed 80 characters')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+91[\-\s]?)?[0]?(91)?[6789]\d{9}$/,
      'Please enter a valid 10-digit Indian mobile number'
    )
    .optional()
    .or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

export const createProductSchema = z.object({
  url: z.string().trim().url('Please provide a valid product URL'),
  targetPrice: optionalNullablePositiveNumber,
  thresholdPercentDrop: z
    .number()
    .positive('Percentage must be greater than 0')
    .max(100, 'Percentage cannot exceed 100%')
    .nullable()
    .optional(),
  // Backward-compatible alias accepted by older clients
  targetDropPercent: z.number().positive().max(100).nullable().optional(),
  notifyOnAnyDrop: z.boolean().optional(),
});

export const updateTrackedItemSchema = z.object({
  targetPrice: optionalNullablePositiveNumber,
  thresholdPercentDrop: z.number().positive().max(100).nullable().optional(),
  notifyOnAnyDrop: z.boolean().optional(),
  isActive: z.boolean().optional(),
  notifyEmail: z.boolean().optional(),
  notifyPush: z.boolean().optional(),
  notifyWhatsApp: z.boolean().optional(),
  notifySms: z.boolean().optional(),
});

export const userSettingsSchema = z.object({
  emailNotify: z.boolean(),
  pushNotify: z.boolean(),
  whatsappNotify: z.boolean().optional(),
  smsNotify: z.boolean().optional(),
  isWishlistPublic: z.boolean().optional(),
  ntfyTopic: z
    .string()
    .trim()
    .max(80)
    .regex(/^[A-Za-z0-9_-]*$/, 'ntfy topic may only contain letters, numbers, - and _')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+91[\-\s]?)?[0]?(91)?[6789]\d{9}$/,
      'Please enter a valid 10-digit Indian mobile number'
    )
    .optional()
    .or(z.literal('')),
});

export const channelSchema = z.object({
  type: z.enum(['DISCORD', 'SLACK', 'NTFY', 'CUSTOM_WEBHOOK']),
  label: z.string().trim().min(1, 'Label is required').max(60),
  target: z
    .string()
    .trim()
    .min(2, 'Target URL or topic is required')
    .max(500)
    .superRefine((val, ctx) => {
      if (val.startsWith('http://') || val.startsWith('https://')) {
        try {
          const parsed = new URL(val);
          if (parsed.protocol !== 'https:') {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Webhook URLs must use HTTPS',
            });
          }
          if (isPrivateOrLocalHost(parsed.hostname)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Private or loopback webhook hosts are not allowed',
            });
          }
        } catch {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid webhook URL' });
        }
      }
    }),
});

export const apiKeyCreateSchema = z.object({
  name: z.string().trim().min(1, 'Key name is required').max(50),
});
