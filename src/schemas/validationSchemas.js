import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

export const customerRegisterSchema = z
  .object({
    name: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().min(11, 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX)'),
    city: z.string().min(2, 'Select or enter your city'),
    address: z.string().min(5, 'Street address is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const vendorRegisterSchema = z
  .object({
    ownerName: z.string().min(2, 'Owner full name is required'),
    storeName: z.string().min(3, 'Store name must be at least 3 characters'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().min(11, 'Enter a valid Bangladesh phone number'),
    city: z.string().min(2, 'City is required'),
    businessAddress: z.string().min(5, 'Business address is required'),
    tradeLicense: z.string().min(4, 'Trade license or NID reference is required'),
    description: z.string().min(15, 'Tell us briefly about your store (min 15 chars)'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const productSchema = z
  .object({
    name: z.string().min(3, 'Product name must be at least 3 characters'),
    sku: z.string().min(3, 'SKU is required'),
    categoryId: z.string().min(1, 'Select a category'),
    subcategoryId: z.string().min(1, 'Select a subcategory'),
    brand: z.string().min(1, 'Brand name is required'),
    regularPrice: z.coerce.number().positive('Regular price must be greater than 0'),
    discountPrice: z.union([
      z.literal(''),
      z.null(),
      z.undefined(),
      z.coerce.number().min(0, 'Discount price must be positive'),
    ]),
    stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
    description: z.string().min(15, 'Description must be at least 15 characters'),
    variantsText: z.string().optional(),
    discountStart: z.string().optional(),
    discountEnd: z.string().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.discountPrice === '' || data.discountPrice === null || data.discountPrice === undefined || Number(data.discountPrice) === 0) {
        return true;
      }
      return Number(data.discountPrice) > 0 && Number(data.discountPrice) < Number(data.regularPrice);
    },
    {
      message: 'Discount price must be greater than 0 and strictly less than regular price',
      path: ['discountPrice'],
    }
  );

export const subcategoryItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, 'Subcategory name is required'),
  otherName: z.string().optional().default(''),
  description: z.string().optional().default(''),
  isActive: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  otherName: z.string().optional().default(''),
  description: z.string().min(5, 'Description is required'),
  commissionRate: z.coerce.number().min(0, 'Min 0%').max(50, 'Max 50%'),
  isCommissionActive: z.boolean().default(true),
  isFeatured: z.boolean().default(true),
  subcategories: z.array(subcategoryItemSchema).min(1, 'Add at least one subcategory'),
});

export const checkoutSchema = z
  .object({
    fullName: z.string().min(2, 'Recipient name is required'),
    phone: z.string().min(11, 'Valid phone number is required'),
    city: z.string().min(2, 'Select a delivery city'),
    area: z.string().min(2, 'Area / Thana is required'),
    addressLine: z.string().min(5, 'Full delivery address is required'),
    paymentMethod: z.enum(['ONLINE', 'COD']),
    paymentGateway: z.enum(['bKash', 'Nagad', 'SSLCommerz', 'Stripe', 'COD']).optional(),
    simulatePaymentFail: z.boolean().optional(),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === 'ONLINE' && !data.paymentGateway) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a payment gateway',
        path: ['paymentGateway'],
      });
    }
  });

export const withdrawalRequestSchema = z.object({
  amount: z.coerce.number().min(1, 'Enter withdrawal amount'),
  payoutMethodId: z.string().min(1, 'Select a saved payout method'),
  notes: z.string().optional(),
});

export const vendorPayoutMethodSchema = z
  .object({
    method: z.enum(['bKash', 'Nagad', 'Rocket', 'Bank Transfer']),
    accountNumber: z.string().min(6, 'Valid account / wallet number required'),
    accountName: z.string().min(2, 'Account holder name is required'),
    bankName: z.string().optional(),
    label: z.string().optional(),
    isDefault: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'Bank Transfer' && (!data.bankName || data.bankName.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Bank name is required for Bank Transfer',
        path: ['bankName'],
      });
    }
  });

export const disputeSchema = z.object({
  reason: z.string().min(4, 'Select or enter a reason'),
  description: z.string().min(15, 'Describe the issue (min 15 characters)'),
});

export const courierAssignSchema = z.object({
  courierProvider: z.enum(['Pathao', 'RedX', 'Steadfast', 'Platform Fleet']),
  courierAwb: z.string().optional(),
});

export const reportSchema = z.object({
  category: z.string().min(1, 'Select a report category'),
  subject: z.string().min(4, 'Subject is required'),
  relatedOrderId: z.string().optional(),
  description: z.string().min(15, 'Provide at least 15 characters explaining the issue'),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().min(1, 'Select a rating').max(5),
  title: z.string().min(3, 'Review title is required'),
  comment: z.string().min(10, 'Write at least 10 characters in your review'),
});

export const adminAccountSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(11, 'Valid phone number is required'),
  department: z.string().min(2, 'Department is required'),
  isActive: z.boolean().default(true),
  permissions: z.array(z.string()),
});

export const heroSlideSchema = z.object({
  badge: z.string().min(2, 'Badge is required'),
  title: z.string().min(4, 'Title is required'),
  subtitle: z.string().min(10, 'Subtitle must be at least 10 characters'),
  ctaLabel: z.string().min(2, 'CTA label is required'),
  ctaLink: z.string().min(1, 'CTA link is required'),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().default(true),
});

export const returnRequestSchema = z
  .object({
    reason: z.string().min(2, 'Select a return reason'),
    reasonDetail: z.string().min(10, 'Please explain the issue (min 10 characters)'),
    refundChannel: z.enum(['ORIGINAL', 'bKash', 'Nagad', 'Bank Transfer']),
    refundAccountNumber: z.string().optional(),
    refundAccountName: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.refundChannel !== 'ORIGINAL') {
      if (!data.refundAccountNumber || data.refundAccountNumber.trim().length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter a valid bKash / Nagad / bank account number',
          path: ['refundAccountNumber'],
        });
      }
      if (!data.refundAccountName || data.refundAccountName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Account holder name is required',
          path: ['refundAccountName'],
        });
      }
    }
  });
