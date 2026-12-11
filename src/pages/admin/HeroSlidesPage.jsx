import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable, TableActions } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Switch } from '@/components/common/Inputs';
import { FormCheckbox, FormFileUpload, FormInput, FormTextarea } from '@/components/forms/FormFields';
import { heroApi } from '@/features/hero/hero.api';
import { queryKeys } from '@/api/queryKeys';
import { heroSlideSchema } from '@/schemas/validationSchemas';
import { confirmAction } from '@/utils/swal';

export const HeroSlidesPage = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [images, setImages] = useState([]);
  const qc = useQueryClient();

  const { data: slides = [], isLoading } = useQuery({
    queryKey: queryKeys.heroSlides.all,
    queryFn: heroApi.getAll,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(heroSlideSchema),
    defaultValues: {
      badge: 'Offer',
      title: '',
      subtitle: '',
      ctaLabel: 'Shop Now',
      ctaLink: '/products',
      sortOrder: 1,
      isActive: true,
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: queryKeys.heroSlides.all });
    qc.invalidateQueries({ queryKey: queryKeys.heroSlides.active });
  };

  const openCreate = () => {
    setEditing(null);
    setImages([]);
    reset({
      badge: 'Offer',
      title: '',
      subtitle: '',
      ctaLabel: 'Shop Now',
      ctaLink: '/products',
      sortOrder: (slides.length || 0) + 1,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (slide) => {
    setEditing(slide);
    setImages(slide.imageUrl ? [slide.imageUrl] : []);
    reset({
      badge: slide.badge,
      title: slide.title,
      subtitle: slide.subtitle,
      ctaLabel: slide.ctaLabel,
      ctaLink: slide.ctaLink,
      sortOrder: slide.sortOrder,
      isActive: slide.isActive !== false,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    const imageUrl = images[0];
    if (!imageUrl) {
      toast.error('Please upload a slide image.');
      return;
    }

    const payload = {
      ...values,
      imageUrl,
    };

    try {
      if (editing) {
        await heroApi.update(editing.id, payload);
        toast.success('Hero slide updated');
      } else {
        await heroApi.create(payload);
        toast.success('Hero slide created');
      }
      refresh();
      setModalOpen(false);
      setEditing(null);
      setImages([]);
    } catch (err) {
      toast.error(err.message || 'Failed to save slide');
    }
  };

  const handleDelete = async (slide) => {
    const ok = await confirmAction({
      title: `Delete "${slide.title}"?`,
      text: 'This offer slide will be removed from the homepage slider.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    await heroApi.remove(slide.id);
    refresh();
    toast.success('Slide deleted');
  };

  const handleToggle = async (slide) => {
    await heroApi.toggleActive(slide.id);
    refresh();
    toast.success(slide.isActive ? 'Slide hidden from homepage' : 'Slide activated');
  };

  const columns = [
    {
      key: 'imageUrl',
      label: 'Image',
      render: (r) => (
        <img
          src={r.imageUrl}
          alt={r.title}
          className="h-12 w-20 rounded-md border border-slate-200 object-cover"
        />
      ),
    },
    {
      key: 'title',
      label: 'Offer',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-[11px] text-slate-500 line-clamp-1">{r.subtitle}</p>
        </div>
      ),
    },
    {
      key: 'badge',
      label: 'Badge',
      render: (r) => <Badge variant="primary">{r.badge}</Badge>,
    },
    {
      key: 'ctaLabel',
      label: 'CTA',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.ctaLabel} → {r.ctaLink}
        </span>
      ),
    },
    {
      key: 'sortOrder',
      label: 'Order',
      sortable: true,
    },
    {
      key: 'isActive',
      label: 'Active',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Switch checked={r.isActive !== false} onChange={() => handleToggle(r)} />
          <StatusBadge status={r.isActive !== false ? 'ACTIVE' : 'INACTIVE'} />
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <TableActions onEdit={() => openEdit(r)} onDelete={() => handleDelete(r)} />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Homepage Offer Slider"
        subtitle="Upload offer images and control what rotates on the storefront hero. Changes appear on the public homepage."
        actions={
          <Button size="sm" leftIcon={Plus} onClick={openCreate}>
            Add Slide
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={slides}
        loading={isLoading}
        searchKeys={['title', 'badge', 'subtitle', 'ctaLabel']}
        emptyTitle="No hero slides yet"
        emptyDescription="Add your first offer image to show on the homepage."
      />

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Offer Slide' : 'Add Offer Slide'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormFileUpload
            label="Slide Image"
            images={images}
            onChange={setImages}
            multiple={false}
            maxFiles={1}
          />
          {!images.length ? (
            <p className="flex items-center gap-1.5 text-xs text-amber-700">
              <ImagePlus className="h-3.5 w-3.5" />
              Upload one wide banner image (recommended 1600×640).
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Badge" name="badge" register={register} error={errors.badge} required />
            <FormInput
              label="Sort Order"
              name="sortOrder"
              type="number"
              register={register}
              error={errors.sortOrder}
            />
          </div>
          <FormInput label="Title" name="title" register={register} error={errors.title} required />
          <FormTextarea
            label="Subtitle"
            name="subtitle"
            register={register}
            error={errors.subtitle}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              label="CTA Button Label"
              name="ctaLabel"
              register={register}
              error={errors.ctaLabel}
              required
            />
            <FormInput
              label="CTA Link"
              name="ctaLink"
              register={register}
              error={errors.ctaLink}
              required
              placeholder="/products or /categories/cat-1"
            />
          </div>
          <FormCheckbox label="Show on homepage" name="isActive" register={register} />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editing ? 'Save Changes' : 'Create Slide'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HeroSlidesPage;
