import { useState } from 'react';
import { Eye, EyeOff, Upload, X } from 'lucide-react';
import { Checkbox, Input, Select, Textarea } from '@/components/common/Inputs';
import { cn } from '@/utils/cn';
export const FormError = ({
  message
}) => {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-rose-600">{message}</p>;
};
const FieldWrapper = ({
  label,
  required,
  hint,
  error,
  children
}) => {
  return <div className="space-y-1">
      {label ? <label className="block text-xs font-medium text-slate-700">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label> : null}
      {children}
      {hint && !error ? <p className="text-[11px] text-slate-400">{hint}</p> : null}
      <FormError message={error} />
    </div>;
};
export const FormInput = ({
  label,
  name,
  register,
  error,
  required,
  hint,
  type,
  className,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputEl = <Input
    type={isPassword ? (showPassword ? 'text' : 'password') : type}
    error={Boolean(error)}
    className={cn(isPassword && 'pr-10', className)}
    {...register ? register(name) : {}}
    {...props}
  />;
  return <FieldWrapper label={label} required={required} hint={hint} error={error?.message || error}>
      {isPassword ? <div className="relative">
          {inputEl}
          <button
            type="button"
            onClick={() => setShowPassword(v => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div> : inputEl}
    </FieldWrapper>;
};
export const FormTextarea = ({
  label,
  name,
  register,
  error,
  required,
  hint,
  ...props
}) => {
  return <FieldWrapper label={label} required={required} hint={hint} error={error?.message || error}>
      <Textarea error={Boolean(error)} {...register ? register(name) : {}} {...props} />
    </FieldWrapper>;
};
export const FormSelect = ({
  label,
  name,
  register,
  error,
  required,
  hint,
  options = [],
  placeholder,
  ...props
}) => {
  return <FieldWrapper label={label} required={required} hint={hint} error={error?.message || error}>
      <Select error={Boolean(error)} {...register ? register(name) : {}} {...props}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map(opt => <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>)}
      </Select>
    </FieldWrapper>;
};
export const FormCheckbox = ({
  label,
  name,
  register,
  error,
  ...props
}) => {
  return <div>
      <Checkbox label={label} {...register ? register(name) : {}} {...props} />
      <FormError message={error?.message || error} />
    </div>;
};
export const FormFileUpload = ({
  label = 'Upload Images',
  images = [],
  onChange,
  multiple = true,
  maxFiles = 5
}) => {
  const handleFiles = e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.slice(0, maxFiles - images.length).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onChange(prev => [...prev, reader.result]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };
  return <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30">
        <Upload className="h-5 w-5 text-slate-400" />
        <span className="mt-1.5 text-xs font-medium text-slate-700">
          Click to upload {multiple ? `up to ${maxFiles} images` : 'an image'}
        </span>
        <span className="mt-0.5 text-[11px] text-slate-400">PNG, JPG, WEBP previewed locally</span>
        <input type="file" accept="image/*" multiple={multiple} onChange={handleFiles} className="hidden" />
      </label>

      {images.length > 0 ? <div className="flex flex-wrap gap-2.5 pt-1">
          {images.map((src, idx) => <div key={idx} className="relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200 bg-white">
              <img src={src} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => onChange(images.filter((_, i) => i !== idx))} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white hover:bg-rose-600 cursor-pointer">
                <X className="h-3 w-3" />
              </button>
            </div>)}
        </div> : null}
    </div>;
};
