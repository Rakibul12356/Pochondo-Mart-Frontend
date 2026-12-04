import { Link } from 'react-router-dom';
import { MainContainer } from '@/components/common/MainContainer';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useCart } from '@/context/CartContext';

export function PublicFooter() {
  const { openCart } = useCart();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <MainContainer className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="inline-block">
              <BrandLogo size="lg" showTagline />
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Shop Smart • Live Better. Bangladesh’s trusted multi-vendor marketplace connecting verified local merchants and official platform essentials with nationwide delivery.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/products" className="hover:text-indigo-600">All Products</Link></li>
              <li>
                <button
                  type="button"
                  onClick={openCart}
                  className="hover:text-indigo-600 cursor-pointer"
                >
                  Shopping Cart
                </button>
              </li>
              <li><Link to="/register/vendor" className="hover:text-indigo-600">Become a Vendor</Link></li>
              <li><Link to="/login" className="hover:text-indigo-600">Demo Accounts Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Company & Help
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/about" className="hover:text-indigo-600">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-indigo-600">Contact Us</Link></li>
              <li><Link to="/faq" className="hover:text-indigo-600">Frequently Asked Questions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Legal & Support
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/privacy-policy" className="hover:text-indigo-600">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-indigo-600">Terms & Conditions</Link></li>
              <li className="text-slate-500 pt-1">Dhaka HQ: Banani Road 11, Dhaka 1213</li>
              <li className="text-slate-500">Support: +880 9612-004455</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Pochondo Marketplace. All rights reserved.</p>
          <p>Currency: Bangladeshi Taka (৳ BDT)</p>
        </div>
      </MainContainer>
    </footer>
  );
}
