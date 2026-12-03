import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/common/Button';
import { Card, CardContent } from '@/components/common/Card';
import { FormError, FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { useAuth } from '@/context/AuthContext';
import { customerRegisterSchema, vendorRegisterSchema } from '@/schemas/validationSchemas';

const BD_CITIES = [
  { value: 'Dhaka', label: 'Dhaka' },
  { value: 'Chattogram', label: 'Chattogram' },
  { value: 'Tangail', label: 'Tangail' },
  { value: 'Rajshahi', label: 'Rajshahi' },
  { value: 'Sylhet', label: 'Sylhet' },
];

export function CustomerRegisterPage() {
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState('');
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(customerRegisterSchema),
    defaultValues: { city: 'Dhaka' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerCustomer(values);
      toast.success('Account created! Welcome to BanglaMart.');
      navigate('/customer', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center py-10 px-4">
      <Card className="w-full max-w-lg">
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Create Customer Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Shop across verified Bangladeshi vendors with fast delivery.
          </p>

          {serverError ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <FormInput label="Full Name" name="name" register={register} error={errors.name} required placeholder="e.g. Nadia Rahman" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Email" name="email" type="email" register={register} error={errors.email} required placeholder="you@example.com" />
              <FormInput label="Phone (BD)" name="phone" register={register} error={errors.phone} required placeholder="017XXXXXXXX" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormSelect label="City" name="city" register={register} error={errors.city} options={BD_CITIES} required />
              <FormInput label="Street Address" name="address" register={register} error={errors.address} required placeholder="House, Road, Area" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    {...register('password')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-9 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FormError message={errors.password?.message} />
              </div>
              <FormInput
                label="Confirm Password"
                name="confirmPassword"
                type={showPass ? 'text' : 'password'}
                register={register}
                error={errors.confirmPassword}
                required
              />
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
              Create Customer Account
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function VendorRegisterPage() {
  const [serverError, setServerError] = useState('');
  const { registerVendor } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vendorRegisterSchema),
    defaultValues: { city: 'Dhaka' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerVendor(values);
      toast.success('Vendor application submitted! Awaiting Admin approval.');
      navigate('/vendor', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Vendor registration failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center py-10 px-4">
      <Card className="w-full max-w-2xl">
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Apply to Sell on BanglaMart</h1>
          <p className="mt-1 text-sm text-slate-500">
            Submit your store details. An Admin reviews and approves vendor accounts before store publishing opens.
          </p>

          {serverError ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Owner Full Name" name="ownerName" register={register} error={errors.ownerName} required />
              <FormInput label="Store Name" name="storeName" register={register} error={errors.storeName} required placeholder="e.g. Dhaka Craft House" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Business Email" name="email" type="email" register={register} error={errors.email} required />
              <FormInput label="Phone Number" name="phone" register={register} error={errors.phone} required placeholder="017XXXXXXXX" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormSelect label="City" name="city" register={register} error={errors.city} options={BD_CITIES} required />
              <FormInput label="Trade License / NID Ref" name="tradeLicense" register={register} error={errors.tradeLicense} required />
            </div>
            <FormInput label="Business Address" name="businessAddress" register={register} error={errors.businessAddress} required />
            <FormTextarea label="Store Description" name="description" register={register} error={errors.description} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Password" name="password" type="password" register={register} error={errors.password} required />
              <FormInput label="Confirm Password" name="confirmPassword" type="password" register={register} error={errors.confirmPassword} required />
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
              Submit Vendor Application
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in to Vendor Portal
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
