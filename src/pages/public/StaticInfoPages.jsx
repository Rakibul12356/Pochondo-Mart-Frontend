import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { MainContainer } from '@/components/common/MainContainer';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Card, CardContent } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input, Textarea } from '@/components/common/Inputs';

export function AboutPage() {
  return (
    <MainContainer className="py-10 space-y-8">
      <PageHeader
        title="About BanglaMart"
        subtitle="Building a transparent, reliable multi-vendor marketplace for Bangladesh."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About Us' }]}
      />
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardContent className="p-6 space-y-2">
            <h3 className="text-base font-bold text-slate-900">Verified Local Vendors</h3>
            <p className="text-sm text-slate-600">
              Every vendor undergoes document and trade-license verification before listing products across Dhaka, Chattogram, Tangail, Rajshahi, and Sylhet.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <h3 className="text-base font-bold text-slate-900">Transparent Commissions</h3>
            <p className="text-sm text-slate-600">
              Category-based commission snapshots ensure fair, predictable settlement for merchants and zero hidden charges on historical orders.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <h3 className="text-base font-bold text-slate-900">72-Hour Escrow Protection</h3>
            <p className="text-sm text-slate-600">
              Vendor earnings are held for 72 hours post-delivery so customer disputes or returns can be resolved cleanly.
            </p>
          </CardContent>
        </Card>
      </div>
    </MainContainer>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Inquiry sent! Our Dhaka support team will respond shortly.');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <MainContainer className="py-10">
      <PageHeader
        title="Contact Us"
        subtitle="Reach out to BanglaMart Marketplace Support"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <Input
                  required
                  type="email"
                  placeholder="Your email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <Input
                required
                placeholder="Subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
              <Textarea
                required
                rows={4}
                placeholder="How can we help?"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
              <Button type="submit">Send Message</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardContent className="p-6 space-y-3 text-sm text-slate-600">
            <h3 className="text-base font-bold text-slate-900">Bangladesh Headquarters</h3>
            <p>House 42, Road 11, Banani, Dhaka 1213</p>
            <p>Support Hotline: +880 9612-004455</p>
            <p>Email: support@banglamart.com.bd</p>
            <p>Hours: Saturday – Thursday, 9:00 AM – 8:00 PM BST</p>
          </CardContent>
        </Card>
      </div>
    </MainContainer>
  );
}

const FAQS = [
  {
    q: 'How does multi-vendor order splitting work?',
    a: 'When your cart contains items from multiple sellers, BanglaMart creates one Parent Order for you and automatically splits fulfillment into separate Vendor Suborders so each store ships quickly.',
  },
  {
    q: 'When can I cancel an order?',
    a: 'Customers can cancel orders before processing begins—specifically when the order is in PENDING or CONFIRMED status. Once PROCESSING, SHIPPED, or DELIVERED begins, cancellation is locked.',
  },
  {
    q: 'How does the 72-hour vendor payout hold work?',
    a: 'After a suborder is marked DELIVERED, vendor earnings stay in Hold Balance for 72 hours (3 days). Once elapsed without a pending dispute or refund, funds release into Available Balance.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'BanglaMart supports Online Payment (demo gateway) and Cash on Delivery (COD) across Bangladesh.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <MainContainer className="py-10">
      <PageHeader
        title="Frequently Asked Questions"
        subtitle="Everything about shopping, orders, and vendor settlements"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]}
      />
      <div className="max-w-3xl space-y-3">
        {FAQS.map((item, idx) => (
          <Card key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="flex w-full items-center justify-between gap-4 p-4 text-left font-semibold text-sm text-slate-900 cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  openIdx === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIdx === idx ? (
              <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
                {item.a}
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </MainContainer>
  );
}

export function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';
  return (
    <MainContainer className="py-10">
      <PageHeader
        title={isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        subtitle="Last updated: December 2026"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: isPrivacy ? 'Privacy Policy' : 'Terms & Conditions' },
        ]}
      />
      <Card className="max-w-4xl">
        <CardContent className="p-6 space-y-4 text-sm leading-relaxed text-slate-600">
          {isPrivacy ? (
            <>
              <p>
                BanglaMart respects your privacy. In this frontend architecture preview, all demo session and order records are persisted locally in your browser via <code>localStorage</code>.
              </p>
              <p>
                Customer delivery addresses, phone numbers, and order histories are shared only with the respective fulfilling vendors for order dispatch and with marketplace administrators for support resolution.
              </p>
            </>
          ) : (
            <>
              <p>
                By placing an order or registering a vendor store on BanglaMart, you agree to abide by marketplace fulfillment SLAs, honest product descriptions, and transparent category commission schedules.
              </p>
              <p>
                Category commission rates are locked as order snapshots at the time of checkout. Vendor payouts are subject to a 72-hour post-delivery hold period.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </MainContainer>
  );
}
