import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card, CardContent } from '@/components/common/Card';
import { FormInput } from '@/components/forms/FormFields';
import { forgotPasswordSchema, resetPasswordSchema } from '@/schemas/validationSchemas';
import { showSuccessAlert } from '@/utils/swal';
export const ForgotPasswordPage = () => {
  const [sentEmail, setSentEmail] = useState('');
  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema)
  });
  const onSubmit = async values => {
    await new Promise(r => setTimeout(r, 250));
    setSentEmail(values.email);
  };
  return <div className="flex min-h-[calc(100vh-140px)] items-center justify-center py-10 px-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          {sentEmail ? <div className="text-center space-y-3">
              <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
              <h1 className="text-xl font-bold text-slate-900">Reset Link Sent</h1>
              <p className="text-xs text-slate-600">
                In this demo preview, a mock password reset link was prepared for{' '}
                <strong>{sentEmail}</strong>.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <Link to="/reset-password">
                  <Button className="w-full">Open Reset Password Form</Button>
                </Link>
                <Link to="/login" className="text-xs font-medium text-indigo-600 hover:underline">
                  Back to Login
                </Link>
              </div>
            </div> : <>
              <h1 className="text-xl font-bold text-slate-900">Forgot Password</h1>
              <p className="mt-1 text-xs text-slate-500">
                Enter your registered email address to receive reset instructions.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
                <FormInput label="Email Address" name="email" type="email" register={register} error={errors.email} required />
                <Button type="submit" loading={isSubmitting} className="w-full">
                  Send Reset Instructions
                </Button>
              </form>
              <p className="mt-4 text-center text-xs text-slate-500">
                <Link to="/login" className="font-medium text-indigo-600 hover:underline">
                  Return to Sign In
                </Link>
              </p>
            </>}
        </CardContent>
      </Card>
    </div>;
};
export const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(resetPasswordSchema)
  });
  const onSubmit = async () => {
    await new Promise(r => setTimeout(r, 200));
    await showSuccessAlert('Password Reset', 'Your demo password has been updated.');
    navigate('/login');
  };
  return <div className="flex min-h-[calc(100vh-140px)] items-center justify-center py-10 px-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">Set New Password</h1>
          <p className="mt-1 text-xs text-slate-500">
            Choose a strong password for your Pochondo account.
          </p>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <FormInput label="New Password" name="password" type="password" register={register} error={errors.password} required />
            <FormInput label="Confirm Password" name="confirmPassword" type="password" register={register} error={errors.confirmPassword} required />
            <Button type="submit" loading={isSubmitting} className="w-full">
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>;
};
