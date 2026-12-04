import { ROLES } from '@/constants/roles';
import { ALL_PERMISSIONS, PERMISSIONS } from '@/constants/permissions';
import { HOLD_DURATION_MS, ORDER_STATUS, PAYMENT_METHODS, PAYMENT_STATUS, PRODUCT_OWNER_TYPE, PRODUCT_STATUS, REFUND_STATUS, REPORT_STATUS, VENDOR_STATUS, WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { calculateItemFinancials, roundMoney } from '@/utils/businessLogic';
import { createPlaceholderArt } from '@/utils/imageArt';
const NOW = new Date('2026-12-03T15:00:00+06:00').getTime();
const hoursAgo = h => new Date(NOW - h * 60 * 60 * 1000).toISOString();
const daysAgo = d => new Date(NOW - d * 24 * 60 * 60 * 1000).toISOString();
const hoursFromIso = (iso, h) => new Date(new Date(iso).getTime() + h * 60 * 60 * 1000).toISOString();
export const DEMO_PASSWORD = 'Password123!';
export const createInitialSeedData = () => {
  const categories = [{
    id: 'cat-1',
    name: 'Electronics',
    otherName: 'ইলেকট্রনিক্স',
    slug: 'electronics',
    description: 'Televisions, audio gear, laptops, and accessories',
    commissionRate: 5,
    isCommissionActive: true,
    isFeatured: true,
    color: '#4f46e5',
    bg: '#eef2ff',
    createdAt: daysAgo(180),
    subcategories: [
      { id: 'sub-1-1', name: 'TVs & Audio', otherName: 'টিভি ও অডিও', description: 'Smart TVs, soundbars, and headphones', isActive: true },
      { id: 'sub-1-2', name: 'Computers & Peripherals', otherName: 'কম্পিউটার ও পেরিফেরাল', description: 'Keyboards, mice, and routers', isActive: true },
      { id: 'sub-1-3', name: 'Electronic Accessories', otherName: 'ইলেকট্রনিক এক্সেসরিজ', description: 'Cables, adapters, and add-ons', isActive: true },
    ],
  }, {
    id: 'cat-2',
    name: 'Fashion & Apparel',
    otherName: 'ফ্যাশন ও পোশাক',
    slug: 'fashion-apparel',
    description: 'Traditional Tangail sarees, panjabis, kurtis, and everyday wear',
    commissionRate: 8,
    isCommissionActive: true,
    isFeatured: true,
    color: '#e11d48',
    bg: '#fff1f2',
    createdAt: daysAgo(180),
    subcategories: [
      { id: 'sub-2-1', name: 'Traditional Wear', otherName: 'ঐতিহ্যবাহী পোশাক', description: 'Sarees, panjabis, and festive wear', isActive: true },
      { id: 'sub-2-2', name: "Women's Fashion", otherName: 'নারী ফ্যাশন', description: 'Kurtis and everyday outfits', isActive: true },
      { id: 'sub-2-3', name: "Men's Fashion", otherName: 'পুরুষদের ফ্যাশন', description: 'Trousers, shirts, and casual wear', isActive: true },
    ],
  }, {
    id: 'cat-3',
    name: 'Groceries & Essentials',
    otherName: 'মুদি ও নিত্যপ্রয়োজনীয়',
    slug: 'groceries-essentials',
    description: 'Organic rice, Sylheti tea, cold-pressed mustard oil, and pantry staples',
    commissionRate: 3,
    isCommissionActive: true,
    isFeatured: true,
    color: '#059669',
    bg: '#ecfdf5',
    createdAt: daysAgo(180),
    subcategories: [
      { id: 'sub-3-1', name: 'Tea & Beverages', otherName: 'চা ও পানীয়', description: 'Tea, coffee, and drinks', isActive: true },
      { id: 'sub-3-2', name: 'Rice & Grains', otherName: 'চাল ও শস্য', description: 'Rice, lentils, and pantry staples', isActive: true },
      { id: 'sub-3-3', name: 'Oils & Dairy', otherName: 'তেল ও দুগ্ধজাত', description: 'Mustard oil, ghee, and cooking essentials', isActive: true },
    ],
  }, {
    id: 'cat-4',
    name: 'Beauty & Cosmetics',
    otherName: 'বিউটি ও কসমেটিক্স',
    slug: 'beauty-cosmetics',
    description: 'Skincare, herbal oils, serums, and personal care',
    commissionRate: 10,
    isCommissionActive: true,
    isFeatured: true,
    color: '#9333ea',
    bg: '#faf5ff',
    createdAt: daysAgo(170),
    subcategories: [
      { id: 'sub-4-1', name: 'Skincare', otherName: 'স্কিনকেয়ার', description: 'Serums, cleansers, and face care', isActive: true },
      { id: 'sub-4-2', name: 'Hair Care', otherName: 'চুলের যত্ন', description: 'Oils and hair treatments', isActive: true },
      { id: 'sub-4-3', name: 'Sun & Body Care', otherName: 'সান ও বডি কেয়ার', description: 'Sunscreen and body products', isActive: true },
    ],
  }, {
    id: 'cat-5',
    name: 'Home & Kitchen',
    otherName: 'হোম ও কিচেন',
    slug: 'home-kitchen',
    description: 'Cookware, rice cookers, bedding, and dining essentials',
    commissionRate: 6,
    isCommissionActive: true,
    isFeatured: true,
    color: '#d97706',
    bg: '#fffbeb',
    createdAt: daysAgo(160),
    subcategories: [
      { id: 'sub-5-1', name: 'Kitchen Appliances', otherName: 'কিচেন অ্যাপ্লায়েন্স', description: 'Rice cookers and kettles', isActive: true },
      { id: 'sub-5-2', name: 'Cookware', otherName: 'রান্নার সামগ্রী', description: 'Pots, pans, and cook sets', isActive: true },
      { id: 'sub-5-3', name: 'Home Living', otherName: 'হোম লিভিং', description: 'Bedding, mats, and home textiles', isActive: true },
    ],
  }, {
    id: 'cat-6',
    name: 'Smartphones & Gadgets',
    otherName: 'স্মার্টফোন ও গ্যাজেট',
    slug: 'smartphones-gadgets',
    description: 'Smartwatches, power banks, earbuds, and mobile accessories',
    commissionRate: 4,
    isCommissionActive: true,
    isFeatured: true,
    color: '#0284c7',
    bg: '#f0f9ff',
    createdAt: daysAgo(150),
    subcategories: [
      { id: 'sub-6-1', name: 'Wearables', otherName: 'ওয়্যারেবল', description: 'Smartwatches and bands', isActive: true },
      { id: 'sub-6-2', name: 'Audio Gadgets', otherName: 'অডিও গ্যাজেট', description: 'Earbuds and portable audio', isActive: true },
      { id: 'sub-6-3', name: 'Charging & Mounts', otherName: 'চার্জিং ও মাউন্ট', description: 'Power banks, chargers, and mounts', isActive: true },
    ],
  }, {
    id: 'cat-7',
    name: 'Books & Stationery',
    otherName: 'বই ও স্টেশনারি',
    slug: 'books-stationery',
    description: 'Bengali literature, academic guides, planners, and office supplies',
    commissionRate: 5,
    isCommissionActive: true,
    isFeatured: true,
    color: '#0d9488',
    bg: '#f0fdfa',
    createdAt: daysAgo(140),
    subcategories: [
      { id: 'sub-7-1', name: 'Literature', otherName: 'সাহিত্য', description: 'Novels and collected works', isActive: true },
      { id: 'sub-7-2', name: 'Academic & Study', otherName: 'একাডেমিক ও স্টাডি', description: 'Guides, handbooks, and planners', isActive: true },
      { id: 'sub-7-3', name: 'Art & Office', otherName: 'আর্ট ও অফিস', description: 'Pencils, organizers, and supplies', isActive: true },
    ],
  }, {
    id: 'cat-8',
    name: 'Health & Wellness',
    otherName: 'স্বাস্থ্য ও ওয়েলনেস',
    slug: 'health-wellness',
    description: 'Honey, black seed oil, blood pressure monitors, and fitness gear',
    commissionRate: 7,
    isCommissionActive: true,
    isFeatured: true,
    color: '#16a34a',
    bg: '#f0fdf4',
    createdAt: daysAgo(130),
    subcategories: [
      { id: 'sub-8-1', name: 'Natural Supplements', otherName: 'প্রাকৃতিক সাপ্লিমেন্ট', description: 'Honey, oils, and superfoods', isActive: true },
      { id: 'sub-8-2', name: 'Health Devices', otherName: 'স্বাস্থ্য ডিভাইস', description: 'Monitors and wellness tools', isActive: true },
      { id: 'sub-8-3', name: 'Fitness Gear', otherName: 'ফিটনেস গিয়ার', description: 'Mats and workout accessories', isActive: true },
    ],
  }];
  const categoryMap = Object.fromEntries(categories.map(c => [c.id, c]));
  const users = [{
    id: 'usr-super-1',
    name: 'Tariqul Islam',
    email: 'superadmin@marketplace.com',
    phone: '01711000001',
    role: ROLES.SUPER_ADMIN,
    isActive: true,
    city: 'Dhaka',
    address: 'Road 11, Banani, Dhaka 1213',
    permissions: ALL_PERMISSIONS,
    createdAt: daysAgo(365)
  }, {
    id: 'usr-admin-1',
    name: 'Farhana Yasmin',
    email: 'admin@marketplace.com',
    phone: '01711000002',
    role: ROLES.ADMIN,
    department: 'Marketplace Operations',
    isActive: true,
    city: 'Dhaka',
    address: 'House 24, Dhanmondi 27, Dhaka 1209',
    permissions: [PERMISSIONS.CUSTOMER_VIEW, PERMISSIONS.CUSTOMER_MANAGE, PERMISSIONS.VENDOR_VIEW, PERMISSIONS.VENDOR_MANAGE, PERMISSIONS.PRODUCT_VIEW, PERMISSIONS.PRODUCT_MANAGE, PERMISSIONS.ORDER_VIEW, PERMISSIONS.ORDER_MANAGE, PERMISSIONS.COMMISSION_VIEW, PERMISSIONS.COMMISSION_MANAGE, PERMISSIONS.REPORT_VIEW, PERMISSIONS.REPORT_MANAGE, PERMISSIONS.WITHDRAWAL_VIEW, PERMISSIONS.WITHDRAWAL_MANAGE, PERMISSIONS.ANALYTICS_VIEW, PERMISSIONS.SETTINGS_MANAGE],
    createdAt: daysAgo(300)
  }, {
    id: 'usr-admin-2',
    name: 'Mahmudul Hasan',
    email: 'admin2@marketplace.com',
    phone: '01811000003',
    role: ROLES.ADMIN,
    department: 'Catalog & Support',
    isActive: true,
    city: 'Chattogram',
    address: 'Nasirabad Housing Society, Chattogram 4000',
    permissions: [PERMISSIONS.CUSTOMER_VIEW, PERMISSIONS.VENDOR_VIEW, PERMISSIONS.PRODUCT_VIEW, PERMISSIONS.PRODUCT_MANAGE, PERMISSIONS.ORDER_VIEW, PERMISSIONS.REPORT_VIEW, PERMISSIONS.REPORT_MANAGE],
    createdAt: daysAgo(210)
  }];
  const vendors = [{
    id: 'vnd-1',
    userId: 'usr-vendor-1',
    ownerName: 'Kamrul Hasan',
    email: 'vendor@marketplace.com',
    phone: '01712345601',
    storeName: 'Dhaka Tech Hub',
    slug: 'dhaka-tech-hub',
    city: 'Dhaka',
    address: 'Level 4, Multiplan Center, New Elephant Road, Dhaka 1205',
    tradeLicense: 'TRAD/DSCC/029481',
    status: VENDOR_STATUS.APPROVED,
    rating: 4.8,
    totalReviews: 142,
    description: 'Authorized electronics, peripherals, and smart gadgets retailer based in Dhaka.',
    payoutInfo: {
      method: 'Bank Transfer',
      bankName: 'Dutch-Bangla Bank',
      accountNumber: '101-110-445582',
      accountName: 'Dhaka Tech Hub'
    },
    joinedAt: daysAgo(240)
  }, {
    id: 'vnd-2',
    userId: 'usr-vendor-2',
    ownerName: 'Sadia Afrin',
    email: 'chattogram.loom@marketplace.com',
    phone: '01812345602',
    storeName: 'Chattogram Loom & Heritage',
    slug: 'chattogram-loom-heritage',
    city: 'Chattogram',
    address: 'GEC Circle, CDA Avenue, Chattogram 4000',
    tradeLicense: 'TRAD/CCC/019832',
    status: VENDOR_STATUS.APPROVED,
    rating: 4.7,
    totalReviews: 98,
    description: 'Authentic handloom sarees, jamdani, panjabis, and artisanal Bangladeshi textiles.',
    payoutInfo: {
      method: 'bKash',
      accountNumber: '01812345602',
      accountName: 'Sadia Afrin'
    },
    joinedAt: daysAgo(210)
  }, {
    id: 'vnd-3',
    userId: 'usr-vendor-3',
    ownerName: 'Rafiqul Chowdhury',
    email: 'sylhet.agro@marketplace.com',
    phone: '01912345603',
    storeName: 'Sylhet Tea & Agro Mart',
    slug: 'sylhet-tea-agro',
    city: 'Sylhet',
    address: 'Zindabazar Main Road, Sylhet 3100',
    tradeLicense: 'TRAD/SCC/004419',
    status: VENDOR_STATUS.APPROVED,
    rating: 4.9,
    totalReviews: 164,
    description: 'Direct-from-estate Sylheti black tea, Sundarbans raw honey, and organic pantry goods.',
    payoutInfo: {
      method: 'Nagad',
      accountNumber: '01912345603',
      accountName: 'Rafiqul Chowdhury'
    },
    joinedAt: daysAgo(195)
  }, {
    id: 'vnd-4',
    userId: 'usr-vendor-4',
    ownerName: 'Nusrat Jahan',
    email: 'rajshahi.silk@marketplace.com',
    phone: '01712345604',
    storeName: 'Rajshahi Silk & Beauty',
    slug: 'rajshahi-silk-beauty',
    city: 'Rajshahi',
    address: 'Shaheb Bazar Zero Point, Rajshahi 6100',
    tradeLicense: 'TRAD/RCC/008912',
    status: VENDOR_STATUS.APPROVED,
    rating: 4.6,
    totalReviews: 76,
    description: 'Pure Rajshahi silk apparel, herbal skincare, and authentic cosmetic essentials.',
    payoutInfo: {
      method: 'bKash',
      accountNumber: '01712345604',
      accountName: 'Nusrat Jahan'
    },
    joinedAt: daysAgo(150)
  }, {
    id: 'vnd-5',
    userId: 'usr-vendor-5',
    ownerName: 'Mizanur Rahman',
    email: 'tangail.organics@marketplace.com',
    phone: '01612345605',
    storeName: 'Tangail Craft & Organics',
    slug: 'tangail-craft-organics',
    city: 'Tangail',
    address: 'Victoria Road, Tangail Sadar 1900',
    tradeLicense: 'TRAD/TM/003218',
    status: VENDOR_STATUS.PENDING,
    rating: 4.5,
    totalReviews: 12,
    description: 'Traditional Tangail tant sarees, cold-pressed oils, and handcrafted bamboo home decor.',
    payoutInfo: {
      method: 'Nagad',
      accountNumber: '01612345605',
      accountName: 'Mizanur Rahman'
    },
    joinedAt: daysAgo(4)
  }];
  vendors.forEach(v => {
    users.push({
      id: v.userId,
      vendorId: v.id,
      name: v.ownerName,
      email: v.email,
      phone: v.phone,
      role: ROLES.VENDOR,
      isActive: v.status !== VENDOR_STATUS.SUSPENDED,
      city: v.city,
      address: v.address,
      createdAt: v.joinedAt
    });
  });
  const customerProfiles = [['Nadia Rahman', 'customer@marketplace.com', '01711223301', 'Dhaka', 'House 18, Road 6, Sector 4, Uttara, Dhaka 1230'], ['Tanvir Ahmed', 'tanvir.ahmed@example.com', '01711223302', 'Dhaka', 'Flat 4B, Block C, Bashundhara R/A, Dhaka 1229'], ['Mim Akter', 'mim.akter@example.com', '01811223303', 'Chattogram', 'Halishahar Housing Estate, Block K, Chattogram 4216'], ['Sajib Hossain', 'sajib.hossain@example.com', '01911223304', 'Tangail', 'Santosh Bazar Road, Tangail 1902'], ['Tasnim Tabassum', 'tasnim.t@example.com', '01611223305', 'Sylhet', 'Amberkhana, Sylhet 3100'], ['Ashraful Alam', 'ashraful.a@example.com', '01711223306', 'Rajshahi', 'Upashahar Sector 2, Rajshahi 6202'], ['Farzana Kabir', 'farzana.k@example.com', '01811223307', 'Dhaka', 'Mirpur 10, Road 4, Dhaka 1216'], ['Imran Khan', 'imran.khan@example.com', '01711223308', 'Dhaka', 'Mohammadpur Tajmahal Road, Dhaka 1207'], ['Sumaiya Islam', 'sumaiya.i@example.com', '01911223309', 'Chattogram', 'Agrabad Commercial Area, Chattogram 4100'], ['Mehedi Hasan', 'mehedi.h@example.com', '01711223310', 'Tangail', 'Kumudini College Road, Tangail 1900'], ['Raisa Sultana', 'raisa.s@example.com', '01811223311', 'Sylhet', 'Shahjalal Upashahar, Block D, Sylhet 3100'], ['Nafis Chowdhury', 'nafis.c@example.com', '01711223312', 'Dhaka', 'Gulshan 2, Road 71, Dhaka 1212'], ['Jannatul Ferdous', 'jannatul.f@example.com', '01611223313', 'Rajshahi', 'Padma Residential Area, Rajshahi 6207'], ['Shafiqul Islam', 'shafiq.i@example.com', '01711223314', 'Dhaka', 'Banasree Block E, Rampura, Dhaka 1219'], ['Laboni Akter', 'laboni.a@example.com', '01911223315', 'Chattogram', 'Panchlaish Residential Area, Chattogram 4203'], ['Ariful Islam', 'ariful.i@example.com', '01711223316', 'Tangail', 'Sakhipur Main Road, Tangail 1950'], ['Samira Zaman', 'samira.z@example.com', '01811223317', 'Dhaka', 'Dhanmondi 9A, House 12, Dhaka 1209'], ['Kazi Fahim', 'kazi.fahim@example.com', '01711223318', 'Sylhet', 'Subid Bazar, Sylhet 3100'], ['Sharmin Nahar', 'sharmin.n@example.com', '01611223319', 'Rajshahi', 'Laxmipur More, Rajshahi 6000'], ['Zahirul Haque', 'zahirul.h@example.com', '01711223320', 'Dhaka', 'Motijheel Commercial Area, Dhaka 1000']];
  const customers = customerProfiles.map(([name, email, phone, city, address], idx) => {
    const id = `usr-cust-${idx + 1}`;
    const createdAt = daysAgo(180 - idx * 6);
    const isBlocked = idx === 18; // 1 blocked customer for realistic Admin testing
    const cust = {
      id,
      name,
      email,
      phone,
      role: ROLES.CUSTOMER,
      city,
      address,
      isActive: !isBlocked,
      isBlocked,
      addresses: [{
        id: `addr-${idx + 1}-1`,
        label: 'Home',
        recipientName: name,
        phone,
        city,
        area: city === 'Dhaka' ? 'Uttara / Dhanmondi' : `${city} Sadar`,
        addressLine: address,
        isDefault: true
      }],
      createdAt
    };
    users.push(cust);
    return cust;
  });

  // 40 realistic products across 8 categories (mix of vendor-owned and platform-owned)
  const rawProducts = [
  // Electronics (cat-1)
  ['Samsung 43" Crystal 4K Smart TV', 'ELC-1001', 'cat-1', 'Samsung', 46500, 42900, 14, 'vnd-1', 'VENDOR', ['43 Inch', 'Black'], true, true, 4.8, 34], ['Logitech MX Master 3S Wireless Mouse', 'ELC-1002', 'cat-1', 'Logitech', 11500, 9950, 28, 'vnd-1', 'VENDOR', ['Graphite', 'Pale Gray'], true, true, 4.9, 52], ['Keychron K2 Mechanical Keyboard', 'ELC-1003', 'cat-1', 'Keychron', 8900, 7800, 19, 'vnd-1', 'VENDOR', ['Brown Switch', 'Red Switch'], false, true, 4.7, 29], ['Sony WH-1000XM5 ANC Headphones', 'ELC-1004', 'cat-1', 'Sony', 36000, 32500, 8, null, 'PLATFORM', ['Midnight Black', 'Silver'], true, true, 4.9, 41], ['TP-Link Archer AX55 Wi-Fi 6 Router', 'ELC-1005', 'cat-1', 'TP-Link', 7400, 6650, 0, 'vnd-1', 'VENDOR', ['Dual Band AX3000'], false, false, 4.6, 18],
  // Fashion & Apparel (cat-2)
  ['Tangail Handloom Jamdani Saree', 'FSH-2001', 'cat-2', 'Heritage Loom', 6800, 5600, 22, 'vnd-2', 'VENDOR', ['Crimson Red', 'Royal Blue'], true, true, 4.9, 47], ['Premium Cotton Eid Panjabi', 'FSH-2002', 'cat-2', 'Aarong Craft', 2650, 2190, 45, 'vnd-2', 'VENDOR', ['M', 'L', 'XL'], true, true, 4.7, 63], ['Rajshahi Pure Silk Festive Saree', 'FSH-2003', 'cat-2', 'Rajshahi Silk', 9500, 8200, 12, 'vnd-4', 'VENDOR', ['Emerald Green', 'Maroon'], true, false, 4.8, 25], ['Linen Casual Summer Kurti', 'FSH-2004', 'cat-2', 'Loom Studio', 1850, 1490, 38, 'vnd-2', 'VENDOR', ['S', 'M', 'L'], false, true, 4.5, 31], ['Men Slim Fit Chino Trousers', 'FSH-2005', 'cat-2', 'Pochondo Basics', 1650, null, 60, null, 'PLATFORM', ['Khaki 32', 'Navy 34'], false, false, 4.4, 22],
  // Groceries & Essentials (cat-3)
  ['Sylhet Sreemangal Orthodox Black Tea 500g', 'GRC-3001', 'cat-3', 'Sylhet Estate', 620, 540, 120, 'vnd-3', 'VENDOR', ['500g Tin', '500g Pouch'], true, true, 4.9, 88], ['Dinajpur Aged Kataribhog Rice 5kg', 'GRC-3002', 'cat-3', 'Agro Bangla', 780, 720, 85, 'vnd-3', 'VENDOR', ['5kg Pack'], true, true, 4.8, 74], ['Cold-Pressed Ghani Mustard Oil 2L', 'GRC-3003', 'cat-3', 'Pabna Pure', 690, 630, 54, 'vnd-3', 'VENDOR', ['2 Liter Bottle'], false, true, 4.7, 45], ['Bogura Premium Shahi Ghee 500g', 'GRC-3004', 'cat-3', 'Dairy Heritage', 920, 850, 0, 'vnd-3', 'VENDOR', ['500g Glass Jar'], false, false, 4.8, 39], ['Organic Red Lentils (Deshi Moshur Dal) 2kg', 'GRC-3005', 'cat-3', 'Pochondo Pantry', 340, 310, 110, null, 'PLATFORM', ['2kg Pack'], false, false, 4.6, 28],
  // Beauty & Cosmetics (cat-4)
  ['Himalayan Rose & Vitamin C Glow Serum', 'BTY-4001', 'cat-4', 'Botanica BD', 1450, 1150, 42, 'vnd-4', 'VENDOR', ['30ml Dropper'], true, true, 4.8, 56], ['Niacinamide 10% + Zinc Pore Clarifier', 'BTY-4002', 'cat-4', 'DermaPure', 1290, 1050, 35, 'vnd-4', 'VENDOR', ['30ml'], true, true, 4.7, 41], ['Aloe & Neem Herbal Face Wash 150ml', 'BTY-4003', 'cat-4', 'Naturals BD', 480, 390, 70, 'vnd-4', 'VENDOR', ['150ml Tube'], false, false, 4.5, 33], ['Argan & Onion Hair Fall Control Oil', 'BTY-4004', 'cat-4', 'Herbal Crown', 760, 640, 29, 'vnd-4', 'VENDOR', ['200ml'], false, true, 4.6, 27], ['SPF 50+ Matte Daily Sunscreen Gel', 'BTY-4005', 'cat-4', 'SunShield', 980, 820, 48, null, 'PLATFORM', ['50g'], true, false, 4.8, 61],
  // Home & Kitchen (cat-5)
  ['Miyako 2.8L Stainless Steel Rice Cooker', 'HMK-5001', 'cat-5', 'Miyako', 3450, 2990, 25, 'vnd-1', 'VENDOR', ['2.8 Liter', 'Silver'], true, true, 4.7, 44], ['Non-Stick Granite 3-Piece Cookware Set', 'HMK-5002', 'cat-5', 'Kiam', 4200, 3590, 18, 'vnd-2', 'VENDOR', ['Charcoal Black'], true, false, 4.6, 32], ['100% Egyptian Cotton King Bedsheet Set', 'HMK-5003', 'cat-5', 'Dhaka Home', 2400, 1950, 30, 'vnd-2', 'VENDOR', ['King Size - Sage', 'King Size - Ivory'], false, true, 4.8, 37], ['Philips 1.5L Rapid Boil Electric Kettle', 'HMK-5004', 'cat-5', 'Philips', 2600, 2290, 22, null, 'PLATFORM', ['1.5L Stainless'], false, false, 4.7, 29], ['Handwoven Shital Pati Bamboo Floor Mat', 'HMK-5005', 'cat-5', 'Sylhet Craft', 1550, 1350, 15, 'vnd-3', 'VENDOR', ['6x7 Feet'], false, false, 4.9, 19],
  // Smartphones & Gadgets (cat-6)
  ['Amazfit GTS 4 Mini Smart Watch', 'GAD-6001', 'cat-6', 'Amazfit', 9800, 8650, 16, 'vnd-1', 'VENDOR', ['Flamingo Pink', 'Midnight Black'], true, true, 4.8, 49], ['Anker PowerCore 20000mAh 30W PD Power Bank', 'GAD-6002', 'cat-6', 'Anker', 4500, 3950, 33, 'vnd-1', 'VENDOR', ['20000mAh Black'], true, true, 4.9, 77], ['Soundcore Liberty 4 NC Wireless Earbuds', 'GAD-6003', 'cat-6', 'Soundcore', 7200, 6400, 21, 'vnd-1', 'VENDOR', ['Velvet Black', 'Navy'], false, true, 4.8, 38], ['Baseus 65W GaN 3-Port Fast Charger', 'GAD-6004', 'cat-6', 'Baseus', 2950, 2550, 0, 'vnd-1', 'VENDOR', ['UK 3-Pin'], false, false, 4.7, 42], ['Pochondo Magnetic MagSafe Car Mount', 'GAD-6005', 'cat-6', 'Pochondo Tech', 1250, 990, 44, null, 'PLATFORM', ['Matte Black'], false, false, 4.5, 16],
  // Books & Stationery (cat-7)
  ['Humayun Ahmed Classic Collector Box (5 Books)', 'BKS-7001', 'cat-7', 'Anyaprokash', 1950, 1650, 26, 'vnd-2', 'VENDOR', ['Hardcover Box'], true, true, 4.9, 91], ['Executive Leatherette Hardbound Planner 2027', 'BKS-7002', 'cat-7', 'PaperCraft BD', 750, 620, 58, 'vnd-2', 'VENDOR', ['Navy Blue', 'Espresso'], false, false, 4.7, 24], ['Faber-Castell 48 Watercolor Pencil Set', 'BKS-7003', 'cat-7', 'Faber-Castell', 1480, 1290, 34, 'vnd-4', 'VENDOR', ['48 Colors Tin'], false, true, 4.8, 31], ['HSC & Admission Physics Formula Handbook', 'BKS-7004', 'cat-7', 'Academic Press', 420, 360, 90, 'vnd-3', 'VENDOR', ['2026 Edition'], false, false, 4.6, 53], ['Ergonomic Mesh Desk Organizer & Pen Stand', 'BKS-7005', 'cat-7', 'OfficeMate', 890, null, 40, null, 'PLATFORM', ['Matte Black'], false, false, 4.4, 14],
  // Health & Wellness (cat-8)
  ['Sundarbans Raw Wildflower Honey 1kg', 'HLW-8001', 'cat-8', 'Sundarban Pure', 1350, 1180, 46, 'vnd-3', 'VENDOR', ['1kg Glass Jar'], true, true, 4.9, 105], ['Extra Virgin Black Seed (Kalojira) Oil 250ml', 'HLW-8002', 'cat-8', 'Natura Agro', 680, 590, 62, 'vnd-3', 'VENDOR', ['250ml Bottle'], false, true, 4.8, 67], ['Omron HEM-7120 Digital BP Monitor', 'HLW-8003', 'cat-8', 'Omron', 3850, 3450, 19, 'vnd-1', 'VENDOR', ['Standard Cuff'], true, false, 4.9, 58], ['6mm Anti-Slip TPE Yoga & Prayer Mat', 'HLW-8004', 'cat-8', 'FitBangla', 1450, 1190, 37, 'vnd-4', 'VENDOR', ['Teal', 'Charcoal'], false, false, 4.6, 23], ['Organic Chia & Flaxseed Superfood Combo 1kg', 'HLW-8005', 'cat-8', 'Sylhet Wellness', 890, 760, 50, 'vnd-3', 'VENDOR', ['500g + 500g'], false, false, 4.7, 36]];
  const subCounters = {};
  const products = rawProducts.map(([name, sku, categoryId, brand, regularPrice, discountPrice, stock, vendorId, ownerType, variants, isFeatured, isTrending, rating, reviewCount], idx) => {
    const cat = categoryMap[categoryId];
    const subs = cat?.subcategories || [];
    const subIdx = subCounters[categoryId] || 0;
    const sub = subs.length ? subs[subIdx % subs.length] : null;
    subCounters[categoryId] = subIdx + 1;
    const art = createPlaceholderArt(name, cat?.bg || '#eef2ff', cat?.color || '#4f46e5');
    const art2 = createPlaceholderArt(`${brand} — ${cat?.name || 'Item'}`, '#f8fafc', cat?.color || '#4f46e5');
    return {
      id: `prd-${idx + 1}`,
      name,
      slug: `${sku.toLowerCase()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
      sku,
      categoryId,
      subcategoryId: sub?.id || null,
      brand,
      regularPrice,
      discountPrice: discountPrice || null,
      stock,
      vendorId,
      ownerType,
      status: PRODUCT_STATUS.ACTIVE,
      variants,
      isFeatured,
      isTrending,
      rating,
      reviewCount,
      soldCount: 15 + idx * 17 % 140,
      description: `${name} by ${brand}. Carefully sourced and quality checked for Pochondo customers across Dhaka, Chattogram, Sylhet, Rajshahi, and Tangail with fast nationwide delivery.`,
      images: [art, art2],
      discountSchedule: discountPrice ? {
        startDate: daysAgo(15),
        endDate: new Date(NOW + 20 * 86400000).toISOString()
      } : null,
      createdAt: daysAgo(90 - idx % 60)
    };
  });

  // Build 30 realistic parent orders with multi-vendor suborders and locked-in commission snapshots
  const orders = [];
  const suborders = [];
  const walletTransactions = [];
  const orderSpecs = [
  // Delivered > 72h ago, already released
  {
    custIdx: 0,
    pIdxs: [0, 5],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 28,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 1,
    pIdxs: [1, 10, 26],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 25,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 2,
    pIdxs: [6, 15],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 22,
    pay: PAYMENT_METHODS.COD,
    released: true
  }, {
    custIdx: 3,
    pIdxs: [3, 35],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 20,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 4,
    pIdxs: [11, 20, 30],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 18,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 5,
    pIdxs: [7, 16, 25],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 16,
    pay: PAYMENT_METHODS.COD,
    released: true
  }, {
    custIdx: 6,
    pIdxs: [2, 21],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 14,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 7,
    pIdxs: [12, 36],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 12,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 8,
    pIdxs: [8, 17, 27],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 10,
    pay: PAYMENT_METHODS.COD,
    released: true
  }, {
    custIdx: 9,
    pIdxs: [19, 31],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 9,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 10,
    pIdxs: [22, 37],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 8,
    pay: PAYMENT_METHODS.ONLINE,
    released: true
  }, {
    custIdx: 11,
    pIdxs: [9, 23, 32],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 7,
    pay: PAYMENT_METHODS.COD,
    released: true
  },
  // Delivered > 72h ago, NOT yet released (ready for 72h hold release simulation!)
  {
    custIdx: 0,
    pIdxs: [10, 26],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 5,
    pay: PAYMENT_METHODS.ONLINE,
    released: false
  }, {
    custIdx: 12,
    pIdxs: [1, 15],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 4,
    pay: PAYMENT_METHODS.ONLINE,
    released: false
  },
  // Delivered < 72h ago (still inside 72-hour hold period!)
  {
    custIdx: 0,
    pIdxs: [6, 35],
    status: ORDER_STATUS.DELIVERED,
    hoursOldDelivered: 24,
    daysOld: 3,
    pay: PAYMENT_METHODS.ONLINE,
    released: false
  }, {
    custIdx: 13,
    pIdxs: [20, 27],
    status: ORDER_STATUS.DELIVERED,
    hoursOldDelivered: 40,
    daysOld: 3,
    pay: PAYMENT_METHODS.COD,
    released: false
  },
  // Delivered > 72h ago WITH pending dispute/refund (must NOT release!)
  {
    custIdx: 14,
    pIdxs: [0],
    status: ORDER_STATUS.DELIVERED,
    daysOld: 6,
    pay: PAYMENT_METHODS.ONLINE,
    released: false,
    hasDispute: true
  },
  // Shipped
  {
    custIdx: 0,
    pIdxs: [18, 30],
    status: ORDER_STATUS.SHIPPED,
    daysOld: 2,
    pay: PAYMENT_METHODS.ONLINE
  }, {
    custIdx: 15,
    pIdxs: [2, 11],
    status: ORDER_STATUS.SHIPPED,
    daysOld: 2,
    pay: PAYMENT_METHODS.COD
  }, {
    custIdx: 16,
    pIdxs: [25, 38],
    status: ORDER_STATUS.SHIPPED,
    daysOld: 2,
    pay: PAYMENT_METHODS.ONLINE
  },
  // Processing
  {
    custIdx: 1,
    pIdxs: [5, 12],
    status: ORDER_STATUS.PROCESSING,
    daysOld: 1,
    pay: PAYMENT_METHODS.ONLINE
  }, {
    custIdx: 2,
    pIdxs: [26, 39],
    status: ORDER_STATUS.PROCESSING,
    daysOld: 1,
    pay: PAYMENT_METHODS.COD
  }, {
    custIdx: 17,
    pIdxs: [7, 21],
    status: ORDER_STATUS.PROCESSING,
    daysOld: 1,
    pay: PAYMENT_METHODS.ONLINE
  },
  // Confirmed (Cancellable by customer)
  {
    custIdx: 0,
    pIdxs: [15, 29],
    status: ORDER_STATUS.CONFIRMED,
    daysOld: 1,
    pay: PAYMENT_METHODS.COD
  }, {
    custIdx: 3,
    pIdxs: [16, 33],
    status: ORDER_STATUS.CONFIRMED,
    daysOld: 1,
    pay: PAYMENT_METHODS.ONLINE
  },
  // Pending (Cancellable by customer)
  {
    custIdx: 0,
    pIdxs: [1, 10],
    status: ORDER_STATUS.PENDING,
    hoursOldCreated: 5,
    pay: PAYMENT_METHODS.COD
  }, {
    custIdx: 4,
    pIdxs: [6, 35],
    status: ORDER_STATUS.PENDING,
    hoursOldCreated: 3,
    pay: PAYMENT_METHODS.ONLINE
  }, {
    custIdx: 19,
    pIdxs: [20, 36],
    status: ORDER_STATUS.PENDING,
    hoursOldCreated: 2,
    pay: PAYMENT_METHODS.COD
  },
  // Cancelled
  {
    custIdx: 0,
    pIdxs: [2],
    status: ORDER_STATUS.CANCELLED,
    daysOld: 6,
    pay: PAYMENT_METHODS.ONLINE,
    cancelReason: 'Changed delivery city; placing a new order.'
  }, {
    custIdx: 6,
    pIdxs: [15, 22],
    status: ORDER_STATUS.CANCELLED,
    daysOld: 4,
    pay: PAYMENT_METHODS.COD,
    cancelReason: 'Ordered wrong shade variant by mistake.'
  }];
  orderSpecs.forEach((spec, idx) => {
    const orderNum = 1001 + idx;
    const orderId = `ORD-${orderNum}`;
    const customer = customers[spec.custIdx];
    const createdAt = spec.hoursOldCreated ? hoursAgo(spec.hoursOldCreated) : daysAgo(spec.daysOld);
    const deliveredAt = spec.status === ORDER_STATUS.DELIVERED ? spec.hoursOldDelivered ? hoursAgo(spec.hoursOldDelivered) : hoursFromIso(createdAt, 36) : null;
    const holdReleaseAt = deliveredAt ? new Date(new Date(deliveredAt).getTime() + HOLD_DURATION_MS).toISOString() : null;

    // Group items by seller (vendorId or PLATFORM)
    const groups = {};
    let parentSubtotal = 0;
    spec.pIdxs.forEach((pIdx, itemOffset) => {
      const prod = products[pIdx];
      const cat = categoryMap[prod.categoryId];
      const qty = (idx + itemOffset) % 2 === 0 ? 1 : 2;
      const unitPrice = prod.discountPrice && prod.discountPrice < prod.regularPrice ? prod.discountPrice : prod.regularPrice;
      const fin = calculateItemFinancials({
        discountedUnitPrice: unitPrice,
        quantity: qty,
        ownerType: prod.ownerType,
        categoryCommissionRate: cat.commissionRate,
        isCommissionActive: cat.isCommissionActive
      });
      parentSubtotal = roundMoney(parentSubtotal + fin.lineTotal);
      const sellerKey = prod.ownerType === PRODUCT_OWNER_TYPE.PLATFORM ? 'PLATFORM' : prod.vendorId;
      if (!groups[sellerKey]) {
        groups[sellerKey] = {
          ownerType: prod.ownerType,
          vendorId: prod.vendorId,
          items: [],
          subtotal: 0,
          commissionAmount: 0,
          vendorEarnings: 0,
          platformRevenue: 0
        };
      }
      groups[sellerKey].items.push({
        id: `oi-${orderNum}-${itemOffset + 1}`,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        image: prod.images[0],
        variant: prod.variants?.[0] || 'Standard',
        categoryId: prod.categoryId,
        categoryName: cat?.name || 'Uncategorized',
        subcategoryId: prod.subcategoryId || null,
        subcategoryName: (cat?.subcategories || []).find((s) => s.id === prod.subcategoryId)?.name || '',
        ownerType: prod.ownerType,
        vendorId: prod.vendorId,
        regularPrice: prod.regularPrice,
        unitPrice,
        quantity: qty,
        ...fin
      });
      groups[sellerKey].subtotal = roundMoney(groups[sellerKey].subtotal + fin.lineTotal);
      groups[sellerKey].commissionAmount = roundMoney(groups[sellerKey].commissionAmount + fin.commissionAmount);
      groups[sellerKey].vendorEarnings = roundMoney(groups[sellerKey].vendorEarnings + fin.vendorEarnings);
      groups[sellerKey].platformRevenue = roundMoney(groups[sellerKey].platformRevenue + fin.platformRevenue);
    });
    const shippingFee = parentSubtotal >= 5000 ? 0 : 80;
    const totalAmount = roundMoney(parentSubtotal + shippingFee);
    const paymentStatus = spec.status === ORDER_STATUS.CANCELLED && spec.pay === PAYMENT_METHODS.ONLINE ? PAYMENT_STATUS.REFUNDED : spec.pay === PAYMENT_METHODS.ONLINE || spec.status === ORDER_STATUS.DELIVERED ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING;
    const suborderIds = [];
    Object.values(groups).forEach((grp, gIdx) => {
      const subId = `SUB-${orderNum}-${gIdx + 1}`;
      suborderIds.push(subId);
      const isVendor = grp.ownerType === PRODUCT_OWNER_TYPE.VENDOR;
      const vendor = isVendor ? vendors.find(v => v.id === grp.vendorId) : null;
      const suborder = {
        id: subId,
        parentOrderId: orderId,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        shippingAddress: `${customer.address}`,
        shippingCity: customer.city,
        ownerType: grp.ownerType,
        vendorId: grp.vendorId,
        sellerName: isVendor ? vendor?.storeName || 'Vendor Store' : 'Pochondo Official',
        items: grp.items,
        subtotal: grp.subtotal,
        commissionAmount: grp.commissionAmount,
        vendorEarnings: grp.vendorEarnings,
        platformRevenue: grp.platformRevenue,
        status: spec.status,
        paymentMethod: spec.pay,
        paymentStatus,
        refundStatus: spec.hasDispute ? REFUND_STATUS.PENDING : spec.status === ORDER_STATUS.CANCELLED && spec.pay === PAYMENT_METHODS.ONLINE ? REFUND_STATUS.PROCESSED : REFUND_STATUS.NONE,
        hasDispute: Boolean(spec.hasDispute),
        cancellationReason: spec.cancelReason || null,
        trackingCode: `BM-TRK-${orderNum}${gIdx + 1}`,
        createdAt,
        deliveredAt,
        holdReleaseAt: isVendor ? holdReleaseAt : null,
        earningsReleased: isVendor ? Boolean(spec.released) : false,
        releasedAt: isVendor && spec.released && holdReleaseAt ? holdReleaseAt : null
      };
      suborders.push(suborder);
      if (isVendor && spec.status === ORDER_STATUS.DELIVERED && spec.released) {
        walletTransactions.push({
          id: `wtx-rel-${subId}`,
          vendorId: grp.vendorId,
          suborderId: subId,
          parentOrderId: orderId,
          type: 'HOLD_RELEASE',
          direction: 'CREDIT',
          amount: grp.vendorEarnings,
          commissionDeducted: grp.commissionAmount,
          description: `72h hold released for suborder ${subId}`,
          createdAt: suborder.releasedAt
        });
      }
    });
    orders.push({
      id: orderId,
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      shippingAddress: {
        recipientName: customer.name,
        phone: customer.phone,
        city: customer.city,
        area: customer.city === 'Dhaka' ? 'Dhanmondi / Uttara' : `${customer.city} Sadar`,
        addressLine: customer.address
      },
      suborderIds,
      subtotal: parentSubtotal,
      shippingFee,
      discountTotal: 0,
      totalAmount,
      paymentMethod: spec.pay,
      paymentStatus,
      refundStatus: spec.hasDispute ? REFUND_STATUS.PENDING : spec.status === ORDER_STATUS.CANCELLED && spec.pay === PAYMENT_METHODS.ONLINE ? REFUND_STATUS.PROCESSED : REFUND_STATUS.NONE,
      status: spec.status,
      cancellationReason: spec.cancelReason || null,
      createdAt,
      deliveredAt
    });
  });

  // Withdrawal requests
  const withdrawals = [{
    id: 'WDR-5001',
    vendorId: 'vnd-1',
    vendorName: 'Dhaka Tech Hub',
    amount: 25000,
    method: 'Bank Transfer',
    accountNumber: '101-110-445582',
    accountName: 'Dhaka Tech Hub',
    status: WITHDRAWAL_STATUS.COMPLETED,
    adminNotes: 'Settled via BEFTN batch #412',
    requestedAt: daysAgo(15),
    processedAt: daysAgo(14)
  }, {
    id: 'WDR-5002',
    vendorId: 'vnd-2',
    vendorName: 'Chattogram Loom & Heritage',
    amount: 8000,
    method: 'bKash',
    accountNumber: '01812345602',
    accountName: 'Sadia Afrin',
    status: WITHDRAWAL_STATUS.COMPLETED,
    adminNotes: 'Paid via bKash merchant disbursement',
    requestedAt: daysAgo(11),
    processedAt: daysAgo(10)
  }, {
    id: 'WDR-5003',
    vendorId: 'vnd-1',
    vendorName: 'Dhaka Tech Hub',
    amount: 12000,
    method: 'Bank Transfer',
    accountNumber: '101-110-445582',
    accountName: 'Dhaka Tech Hub',
    status: WITHDRAWAL_STATUS.PENDING,
    adminNotes: '',
    requestedAt: daysAgo(1),
    processedAt: null
  }, {
    id: 'WDR-5004',
    vendorId: 'vnd-3',
    vendorName: 'Sylhet Tea & Agro Mart',
    amount: 4500,
    method: 'Nagad',
    accountNumber: '01912345603',
    accountName: 'Rafiqul Chowdhury',
    status: WITHDRAWAL_STATUS.APPROVED,
    adminNotes: 'Verified wallet balance. Scheduled for payout.',
    requestedAt: daysAgo(2),
    processedAt: daysAgo(1)
  }];
  withdrawals.filter(w => w.status === WITHDRAWAL_STATUS.COMPLETED).forEach(w => {
    walletTransactions.push({
      id: `wtx-wdr-${w.id}`,
      vendorId: w.vendorId,
      withdrawalId: w.id,
      type: 'WITHDRAWAL',
      direction: 'DEBIT',
      amount: w.amount,
      commissionDeducted: 0,
      description: `Withdrawal payout via ${w.method} (${w.id})`,
      createdAt: w.processedAt
    });
  });
  const reviews = [{
    id: 'rev-1',
    productId: 'prd-1',
    vendorId: 'vnd-1',
    customerId: 'usr-cust-1',
    customerName: 'Nadia Rahman',
    rating: 5,
    title: 'Sharp 4K display and genuine warranty',
    comment: 'Delivered to Uttara within 24 hours. Picture clarity is crisp and Tizen OS runs smoothly.',
    images: [],
    createdAt: daysAgo(20)
  }, {
    id: 'rev-2',
    productId: 'prd-6',
    vendorId: 'vnd-2',
    customerId: 'usr-cust-1',
    customerName: 'Nadia Rahman',
    rating: 5,
    title: 'Authentic Tangail weave!',
    comment: 'Colors look even richer in person. Packaging was neat and gift-ready.',
    images: [],
    createdAt: daysAgo(18)
  }, {
    id: 'rev-3',
    productId: 'prd-11',
    vendorId: 'vnd-3',
    customerId: 'usr-cust-2',
    customerName: 'Tanvir Ahmed',
    rating: 5,
    title: 'Fresh aroma straight from Sreemangal',
    comment: 'Best loose leaf tea I have ordered online in Dhaka.',
    images: [],
    createdAt: daysAgo(15)
  }, {
    id: 'rev-4',
    productId: 'prd-27',
    vendorId: 'vnd-1',
    customerId: 'usr-cust-2',
    customerName: 'Tanvir Ahmed',
    rating: 4,
    title: 'Fast 30W charging, slightly heavy',
    comment: 'Charges my phone and tablet quickly during load-shedding.',
    images: [],
    createdAt: daysAgo(10)
  }];
  const reports = [{
    id: 'REP-201',
    reporterId: 'usr-vendor-1',
    reporterRole: ROLES.VENDOR,
    reporterName: 'Dhaka Tech Hub',
    category: 'Order Issue',
    subject: 'Customer opened dispute after courier signature',
    relatedOrderId: 'ORD-1017',
    description: 'Order ORD-1017 was signed and delivered 6 days ago, but a refund dispute is still marked pending.',
    status: REPORT_STATUS.IN_REVIEW,
    adminResponse: 'Courier POD copy requested from Steadfast Logistics. Reviewing today.',
    createdAt: daysAgo(3),
    updatedAt: daysAgo(1)
  }, {
    id: 'REP-202',
    reporterId: 'usr-vendor-2',
    reporterRole: ROLES.VENDOR,
    reporterName: 'Chattogram Loom & Heritage',
    category: 'Payment Issue',
    subject: 'Confirm BEFTN settlement reference for WDR-5002',
    relatedOrderId: '',
    description: 'Kindly share the transaction ID for our recent payout.',
    status: REPORT_STATUS.RESOLVED,
    adminResponse: 'bKash disbursement TRX-99482019 shared via email and wallet logs.',
    createdAt: daysAgo(9),
    updatedAt: daysAgo(8)
  }, {
    id: 'REP-203',
    reporterId: 'usr-cust-1',
    reporterRole: ROLES.CUSTOMER,
    reporterName: 'Nadia Rahman',
    category: 'Product Issue',
    subject: 'Courier rescheduled evening delivery slot',
    relatedOrderId: 'ORD-1018',
    description: 'Requesting morning delivery between 10 AM and 1 PM at Uttara Sector 4.',
    status: REPORT_STATUS.OPEN,
    adminResponse: '',
    createdAt: hoursAgo(8),
    updatedAt: hoursAgo(8)
  }];
  const notifications = [{
    id: 'ntf-1',
    userId: 'usr-cust-1',
    title: 'Order ORD-1018 Shipped',
    message: 'Your order is out for delivery with Pochondo Express.',
    type: 'ORDER',
    isRead: false,
    createdAt: hoursAgo(4)
  }, {
    id: 'ntf-2',
    userId: 'usr-cust-1',
    title: 'Stock Alert Active',
    message: 'We will notify you immediately when TP-Link Archer AX55 is restocked.',
    type: 'STOCK',
    isRead: true,
    createdAt: daysAgo(2)
  }, {
    id: 'ntf-3',
    userId: 'usr-vendor-1',
    title: 'Earnings Eligible for 72h Hold Release',
    message: 'Completed suborders have passed the 72-hour hold period and can be released to your Available Balance.',
    type: 'WALLET',
    isRead: false,
    createdAt: hoursAgo(2)
  }, {
    id: 'ntf-4',
    userId: 'usr-admin-1',
    title: 'New Vendor Application Pending',
    message: 'Tangail Craft & Organics submitted a vendor application for approval.',
    type: 'VENDOR',
    isRead: false,
    createdAt: daysAgo(4)
  }, {
    id: 'ntf-5',
    userId: 'usr-super-1',
    title: 'Weekly Revenue Summary Ready',
    message: 'Platform commission and vendor payout reports updated for December.',
    type: 'SYSTEM',
    isRead: false,
    createdAt: hoursAgo(6)
  }];
  const stockAlerts = [{
    id: 'sa-1',
    customerId: 'usr-cust-1',
    productId: 'prd-5',
    productName: 'TP-Link Archer AX55 Wi-Fi 6 Router',
    notified: false,
    createdAt: daysAgo(2)
  }];
  const wishlists = {
    'usr-cust-1': ['prd-4', 'prd-6', 'prd-26']
  };
  const coupons = [{
    id: 'cpn-1',
    code: 'BANGLA10',
    discountPercent: 10,
    maxDiscount: 1000,
    minOrderAmount: 1500,
    isActive: true,
    expiresAt: new Date(NOW + 30 * 86400000).toISOString()
  }, {
    id: 'cpn-2',
    code: 'DHAKA200',
    discountFlat: 200,
    minOrderAmount: 2000,
    isActive: true,
    expiresAt: new Date(NOW + 15 * 86400000).toISOString()
  }];
  const auditLogs = [{
    id: 'aud-1',
    actorName: 'Tariqul Islam',
    actorRole: ROLES.SUPER_ADMIN,
    action: 'Updated Admin permissions for Farhana Yasmin',
    module: 'Roles & Permissions',
    createdAt: daysAgo(12)
  }, {
    id: 'aud-2',
    actorName: 'Farhana Yasmin',
    actorRole: ROLES.ADMIN,
    action: 'Processed withdrawal WDR-5001 (৳25,000) for Dhaka Tech Hub',
    module: 'Withdrawals',
    createdAt: daysAgo(14)
  }, {
    id: 'aud-3',
    actorName: 'Farhana Yasmin',
    actorRole: ROLES.ADMIN,
    action: 'Approved vendor Rajshahi Silk & Beauty',
    module: 'Vendors',
    createdAt: daysAgo(150)
  }];
  const settings = {
    marketplaceName: 'Pochondo',
    tagline: 'Shop Smart • Live Better',
    supportEmail: 'support@pochondo.com.bd',
    supportPhone: '+880 9612-004455',
    defaultHoldHours: 72,
    freeShippingThreshold: 5000,
    standardShippingFee: 80,
    minWithdrawalAmount: 500,
    platformExpensesMonthly: 18500,
    maintenanceMode: false,
    autoPublishVendorProducts: true
  };
  return {
    users,
    vendors,
    customers,
    categories,
    products,
    orders,
    suborders,
    walletTransactions,
    withdrawals,
    reviews,
    reports,
    notifications,
    stockAlerts,
    wishlists,
    coupons,
    auditLogs,
    settings
  };
};
