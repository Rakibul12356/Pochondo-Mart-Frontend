import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { formatBDT } from '@/utils/formatters';

const CHART_COLORS = [
  '#4f46e5',
  '#10b981',
  '#f59e0b',
  '#0ea5e9',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6',
  '#64748b',
];

function BdtTooltip({ active, payload, label, currency = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      {label ? <p className="mb-1 font-semibold text-slate-800">{label}</p> : null}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-slate-900">
            {currency ? formatBDT(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RevenueLineChart({
  data = [],
  title = 'Revenue Overview',
  subtitle = 'Sales and platform income trend',
  series = [
    { dataKey: 'gmv', name: 'Gross Sales', color: '#4f46e5' },
    { dataKey: 'platformRevenue', name: 'Platform Revenue', color: '#10b981' },
  ],
  xKey = 'label',
  height = 280,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle subtitle={subtitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `৳${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
              />
              <Tooltip content={<BdtTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {series.map((s) => (
                <Line
                  key={s.dataKey}
                  type="monotone"
                  dataKey={s.dataKey}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function SalesBarChart({
  data = [],
  title = 'Monthly Sales',
  subtitle = 'Gross sales vs platform revenue',
  bars = [
    { dataKey: 'sales', name: 'Sales', color: '#4f46e5' },
    { dataKey: 'platformIncome', name: 'Platform Revenue', color: '#10b981' },
  ],
  xKey = 'month',
  height = 280,
  currency = true,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle subtitle={subtitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  currency ? `৳${v >= 1000 ? `${Math.round(v / 1000)}k` : v}` : v
                }
              />
              <Tooltip content={<BdtTooltip currency={currency} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {bars.map((b) => (
                <Bar
                  key={b.dataKey}
                  dataKey={b.dataKey}
                  name={b.name}
                  fill={b.color}
                  radius={[6, 6, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function CategoryPieChart({
  data = [],
  title = 'Sales by Category',
  subtitle = 'Share of marketplace sales',
  dataKey = 'sales',
  nameKey = 'name',
  height = 280,
  currency = true,
}) {
  const cleanData = data.filter((d) => Number(d[dataKey]) > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle subtitle={subtitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={cleanData}
                dataKey={dataKey}
                nameKey={nameKey}
                cx="50%"
                cy="48%"
                innerRadius={52}
                outerRadius={88}
                paddingAngle={2}
              >
                {cleanData.map((_, idx) => (
                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<BdtTooltip currency={currency} />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function OrderStatusChart({
  data = [],
  title = 'Order Status Distribution',
  subtitle = 'Current order lifecycle breakdown',
  height = 280,
}) {
  return (
    <CategoryPieChart
      data={data}
      title={title}
      subtitle={subtitle}
      dataKey="value"
      nameKey="name"
      height={height}
      currency={false}
    />
  );
}

export function VendorPerformanceChart({
  data = [],
  title = 'Vendor Performance',
  subtitle = 'Sales and vendor earnings comparison',
  height = 280,
}) {
  return (
    <SalesBarChart
      data={data}
      title={title}
      subtitle={subtitle}
      xKey="name"
      height={height}
      bars={[
        { dataKey: 'sales', name: 'Gross Sales', color: '#4f46e5' },
        { dataKey: 'earnings', name: 'Vendor Earnings', color: '#10b981' },
        { dataKey: 'commission', name: 'Commission', color: '#f59e0b' },
      ]}
    />
  );
}

export function CommissionChart({
  data = [],
  title = 'Commission Revenue Trend',
  subtitle = 'Platform commission collected over time',
  xKey = 'label',
  dataKey = 'commission',
  height = 280,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle subtitle={subtitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="commGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `৳${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
              />
              <Tooltip content={<BdtTooltip />} />
              <Area
                type="monotone"
                dataKey={dataKey}
                name="Commission Revenue"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#commGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
