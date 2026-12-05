import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  ChartNoAxesCombined,
  CloudOff,
  IndianRupee,
  Info,
  PackageCheck,
  PackageX,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { formatINR } from '../utils/format';
import { ORDER_STATUSES, statusLabel } from '../utils/orderStatus';

const STATUS_BAR_COLORS = {
  PENDING_PAYMENT: 'bg-orange-400',
  PLACED: 'bg-amber-400',
  CONFIRMED: 'bg-brand-500',
  PROCESSING: 'bg-indigo-500',
  OUT_FOR_DELIVERY: 'bg-pink-500',
  DELIVERED: 'bg-emerald-500',
  CANCELLED: 'bg-rose-400',
  UNKNOWN: 'bg-slate-400',
};

function formatShortTrendDate(isoDate) {
  if (!isoDate) return 'Unknown';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function KpiCard({ label, value, sub, icon: Icon, tone = 'blue', loading }) {
  const isPink = tone === 'pink';
  return (
    <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-sm transition-card flex flex-col justify-between gap-3 relative overflow-hidden">
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${
          isPink ? 'bg-pink-500' : 'bg-brand-500'
        }`}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isPink ? 'bg-pink-50 text-pink-600' : 'bg-sky-50 text-brand-600'
          }`}
        >
          <Icon className="w-5 h-5" strokeWidth={1.9} />
        </div>
      </div>
      <div>
        {loading ? (
          <div className="h-8 w-28 rounded-lg bg-slate-100 animate-pulse" />
        ) : (
          <p className="text-2xl sm:text-3xl font-bold font-display text-slate-900 break-words">
            {value}
          </p>
        )}
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function DailyOrderTrendsChart({ trends, loading }) {
  const [selectedIndex, setSelectedIndex] = useState(null);

  useEffect(() => {
    if (trends.length > 0) {
      setSelectedIndex(trends.length - 1);
    } else {
      setSelectedIndex(null);
    }
  }, [trends]);

  const chartModel = useMemo(() => {
    if (!trends.length) return null;
    const width = 680;
    const height = 220;
    const padLeft = 18;
    const padRight = 18;
    const padTop = 20;
    const padBottom = 30;
    const innerWidth = width - padLeft - padRight;
    const innerHeight = height - padTop - padBottom;

    const maxValue = Math.max(...trends.map((t) => Number(t.orderValue) || 0), 0);
    const yScaleMax = maxValue > 0 ? maxValue * 1.15 : 100;

    const points = trends.map((item, idx) => {
      const value = Number(item.orderValue) || 0;
      const x =
        trends.length === 1
          ? padLeft + innerWidth / 2
          : padLeft + (idx / (trends.length - 1)) * innerWidth;
      const y = padTop + innerHeight - (value / yScaleMax) * innerHeight;
      return {
        ...item,
        orderValue: value,
        orderCount: Number(item.orderCount) || 0,
        x,
        y,
      };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(' ');

    const baselineY = padTop + innerHeight;
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baselineY} L ${points[0].x.toFixed(2)} ${baselineY} Z`
        : '';

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      baselineY,
      innerHeight,
      maxValue,
      yScaleMax,
      points,
      linePath,
      areaPath,
    };
  }, [trends]);

  const activePoint =
    chartModel && selectedIndex !== null && chartModel.points[selectedIndex]
      ? chartModel.points[selectedIndex]
      : chartModel?.points[chartModel.points.length - 1] || null;

  return (
    <div className="lg:col-span-3 bg-white rounded-3xl border border-sky-100 shadow-sm p-6 flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-bold text-slate-900 font-display text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-500" />
            Daily Order Value Trends
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Active non-cancelled, non-pending-payment order totals by date (UTC)
          </p>
        </div>

        {activePoint && !loading && (
          <div className="px-3 py-2 rounded-xl bg-sky-50/80 border border-sky-100 text-xs flex items-center gap-3 self-start sm:self-auto">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">
                {formatShortTrendDate(activePoint.date)}
              </span>
              <span className="font-bold text-slate-900">{formatINR(activePoint.orderValue)}</span>
            </div>
            <div className="h-6 w-px bg-sky-200" />
            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">
                Orders
              </span>
              <span className="font-semibold text-brand-700">{activePoint.orderCount}</span>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-56 rounded-2xl bg-slate-100 animate-pulse" />
      ) : !chartModel ? (
        <div className="h-56 rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 flex flex-col items-center justify-center text-center p-6">
          <TrendingUp className="w-7 h-7 text-brand-400 mb-2" />
          <p className="text-sm font-medium text-slate-700">No daily order value data yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Trends will appear once non-cancelled orders with timestamps are recorded.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
              className="w-full min-w-[420px] h-56 overflow-visible"
              role="img"
              aria-label="Daily order value trends chart"
            >
              <defs>
                <linearGradient id="qkOrderTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#009CD4" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#FA79C5" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id="qkOrderTrendStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#009CD4" />
                  <stop offset="100%" stopColor="#FA79C5" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((ratio) => {
                const y = chartModel.padTop + chartModel.innerHeight * ratio;
                return (
                  <line
                    key={ratio}
                    x1={chartModel.padLeft}
                    x2={chartModel.width - chartModel.padRight}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray={ratio === 1 ? undefined : '4 4'}
                    strokeWidth="1"
                  />
                );
              })}

              {chartModel.areaPath && (
                <path d={chartModel.areaPath} fill="url(#qkOrderTrendFill)" />
              )}

              {chartModel.points.length > 1 && (
                <path
                  d={chartModel.linePath}
                  fill="none"
                  stroke="url(#qkOrderTrendStroke)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {chartModel.points.map((point, index) => {
                const isSelected = activePoint?.date === point.date;
                const barWidth = Math.min(
                  26,
                  Math.max(10, 260 / Math.max(chartModel.points.length, 1))
                );
                const barHeight = Math.max(0, chartModel.baselineY - point.y);

                return (
                  <g
                    key={point.date}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => setSelectedIndex(index)}
                  >
                    {chartModel.points.length === 1 && (
                      <rect
                        x={point.x - barWidth / 2}
                        y={point.y}
                        width={barWidth}
                        height={barHeight}
                        rx="6"
                        fill="url(#qkOrderTrendFill)"
                      />
                    )}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? '#FA79C5' : '#009CD4'}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    {(chartModel.points.length <= 8 ||
                      index === 0 ||
                      index === chartModel.points.length - 1 ||
                      index % Math.ceil(chartModel.points.length / 6) === 0) && (
                      <text
                        x={point.x}
                        y={chartModel.baselineY + 18}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-medium"
                      >
                        {formatShortTrendDate(point.date)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Peak daily order value:{' '}
              <strong className="text-slate-800">{formatINR(chartModel.maxValue)}</strong>
            </span>
            <span>
              Days tracked: <strong className="text-slate-800">{trends.length}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function OrdersByStatusCard({ ordersByStatus, totalOrders, loading }) {
  const statusEntries = useMemo(() => {
    const map = ordersByStatus || {};
    const orderedKeys = [
      ...ORDER_STATUSES,
      ...Object.keys(map).filter((k) => !ORDER_STATUSES.includes(k)),
    ];
    const seen = new Set();
    return orderedKeys
      .filter((key) => {
        if (seen.has(key)) return false;
        seen.add(key);
        return key in map || ORDER_STATUSES.includes(key);
      })
      .map((status) => ({
        status,
        count: Number(map[status]) || 0,
      }))
      .filter((entry) => ORDER_STATUSES.includes(entry.status) || entry.count > 0);
  }, [ordersByStatus]);

  return (
    <div className="lg:col-span-2 bg-white rounded-3xl border border-sky-100 shadow-sm p-6">
      <div className="mb-5">
        <h3 className="font-bold text-slate-900 font-display text-base">Orders by Status</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Distribution across {totalOrders} total {totalOrders === 1 ? 'order' : 'orders'}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
              <div className="h-2 w-full rounded-full bg-slate-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : totalOrders === 0 ? (
        <div className="h-48 rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 flex flex-col items-center justify-center text-center p-6">
          <ShoppingCart className="w-7 h-7 text-brand-400 mb-2" />
          <p className="text-sm font-medium text-slate-700">No orders placed yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Order status counts will populate once orders are created.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {statusEntries.map(({ status, count }) => {
            const percent = totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;
            const barClass = STATUS_BAR_COLORS[status] || 'bg-brand-500';
            return (
              <div key={status}>
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <span className="font-medium text-slate-700">{statusLabel(status)}</span>
                  <span className="text-slate-600">
                    <span className="font-semibold text-slate-900">{count}</span>
                    <span className="text-slate-400 font-mono text-[11px] ml-1.5">
                      {percent}%
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${barClass} transition-all duration-700`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TopProductsCard({ topProducts, loading }) {
  const maxUnits = useMemo(
    () => Math.max(...topProducts.map((p) => Number(p.unitsOrdered) || 0), 1),
    [topProducts]
  );

  return (
    <div className="bg-white rounded-3xl border border-sky-100 shadow-sm p-6">
      <div className="mb-5">
        <h3 className="font-bold text-slate-900 font-display text-base">
          Top 5 Products by Units Ordered
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Ranked from active non-cancelled, non-pending-payment order items
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : topProducts.length === 0 ? (
        <div className="h-52 rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 flex flex-col items-center justify-center text-center p-6">
          <ShoppingCart className="w-7 h-7 text-pink-400 mb-2" />
          <p className="text-sm font-medium text-slate-700">No product order activity yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Non-cancelled order items are required to rank top products.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {topProducts.map((product, index) => {
            const units = Number(product.unitsOrdered) || 0;
            const widthPercent = Math.round((units / maxUnits) * 100);
            return (
              <div
                key={product.productId || `${product.name}-${index}`}
                className="p-3.5 rounded-2xl border border-slate-100 bg-sky-50/30 hover:bg-sky-50/60 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0 ${
                        index % 2 === 0 ? 'bg-brand-500' : 'bg-pink-500'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {product.name || 'Unknown Product'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {product.category || 'Uncategorized'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900">
                      {units} {units === 1 ? 'unit' : 'units'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Order value: {formatINR(product.orderValue)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full bg-brand-gradient transition-all duration-700"
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CategoryDistributionCard({ categories, loading }) {
  const totalProducts = useMemo(
    () => categories.reduce((sum, item) => sum + (Number(item.productCount) || 0), 0),
    [categories]
  );

  return (
    <div className="bg-white rounded-3xl border border-sky-100 shadow-sm p-6">
      <div className="mb-5">
        <h3 className="font-bold text-slate-900 font-display text-base flex items-center gap-2">
          <Tag className="w-4 h-4 text-pink-500" />
          Product Category Distribution
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Catalogue breakdown and stock units per category
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="h-52 rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 flex flex-col items-center justify-center text-center p-6">
          <Tag className="w-7 h-7 text-brand-400 mb-2" />
          <p className="text-sm font-medium text-slate-700">No product categories available</p>
          <p className="text-xs text-slate-500 mt-1">
            Add products to the catalogue to view category distribution.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((cat, idx) => {
            const count = Number(cat.productCount) || 0;
            const stockUnits = Number(cat.totalStockUnits) || 0;
            const percent = totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0;

            return (
              <div key={cat.category || idx} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-slate-800 truncate">
                    {cat.category || 'Uncategorized'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 text-slate-600">
                    <span>
                      <strong className="text-slate-900">{count}</strong>{' '}
                      {count === 1 ? 'product' : 'products'} ({percent}%)
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-brand-700 font-medium">{stockUnits} units</span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-700 ${
                      idx % 2 === 0 ? 'bg-brand-500' : 'bg-pink-500'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StockAlertList({
  title,
  subtitle,
  products,
  emptyMessage,
  variant,
  loading,
}) {
  const isOutOfStock = variant === 'out';
  const Icon = isOutOfStock ? PackageX : AlertTriangle;

  return (
    <div className="bg-white rounded-3xl border border-sky-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div>
          <h4 className="font-bold text-slate-900 font-display text-base flex items-center gap-2">
            <Icon
              className={`w-4 h-4 ${isOutOfStock ? 'text-rose-500' : 'text-amber-500'}`}
            />
            {title}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            isOutOfStock
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200'
          }`}
        >
          {products.length}
        </span>
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <PackageCheck className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-sky-50/60 border-b border-slate-100 text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Stock</th>
                <th className="px-6 py-3 font-semibold text-right">Threshold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((item, idx) => (
                <tr key={item.id || `${item.name}-${idx}`} className="hover:bg-sky-50/30 transition">
                  <td className="px-6 py-3 font-semibold text-slate-800">
                    {item.name || 'Unnamed Product'}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {item.category || 'Uncategorized'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold ${
                        item.stockQuantity <= 0
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.stockQuantity}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right text-slate-500 font-mono">
                    {item.lowStockThreshold}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAnalyticsSummary();
      setSummary(data || null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err?.message || 'Could not load analytics summary from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const totalOrders = summary?.totalOrders ?? 0;
  const nonCancelledOrders = summary?.nonCancelledOrders ?? 0;
  const cancelledOrders = summary?.cancelledOrders ?? 0;
  const nonCancelledOrderValue = summary?.nonCancelledOrderValue ?? 0;
  const averageOrderValue = summary?.averageOrderValue ?? 0;
  const verifiedPaidRevenue = summary?.verifiedPaidRevenue ?? 0;
  const uniqueCustomers = summary?.uniqueCustomers ?? 0;
  const ordersByStatus = summary?.ordersByStatus ?? {};
  const pendingPaymentOrders = Number(ordersByStatus?.PENDING_PAYMENT) || 0;
  const dailyOrderValueTrends = Array.isArray(summary?.dailyOrderValueTrends)
    ? summary.dailyOrderValueTrends
    : [];
  const topProducts = Array.isArray(summary?.topProducts) ? summary.topProducts : [];
  const categoryDistribution = Array.isArray(summary?.categoryDistribution)
    ? summary.categoryDistribution
    : [];
  const inventory = summary?.inventory ?? {
    totalProducts: 0,
    totalStockUnits: 0,
    totalInventoryValue: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    lowStockProducts: [],
    outOfStockProducts: [],
  };

  const lowStockProducts = Array.isArray(inventory.lowStockProducts)
    ? inventory.lowStockProducts
    : [];
  const outOfStockProducts = Array.isArray(inventory.outOfStockProducts)
    ? inventory.outOfStockProducts
    : [];

  const isInitialLoading = loading && !summary;

  const kpiCards = [
    {
      label: 'Total Orders',
      value: totalOrders,
      sub:
        pendingPaymentOrders > 0
          ? `${nonCancelledOrders} active • ${pendingPaymentOrders} pending payment • ${cancelledOrders} cancelled`
          : `${nonCancelledOrders} active • ${cancelledOrders} cancelled`,
      icon: ShoppingCart,
      tone: 'blue',
    },
    {
      label: 'Non-Cancelled Order Value (Unverified)',
      value: formatINR(nonCancelledOrderValue),
      sub: `Active total across ${nonCancelledOrders} ${
        nonCancelledOrders === 1 ? 'order' : 'orders'
      } (includes uncollected COD)`,
      icon: IndianRupee,
      tone: 'pink',
    },
    {
      label: 'Verified Paid Revenue',
      value: formatINR(verifiedPaidRevenue),
      sub: 'Confirmed Razorpay & admin-confirmed COD collections only',
      icon: ShieldCheck,
      tone: 'blue',
    },
    {
      label: 'Average Order Value',
      value: formatINR(averageOrderValue),
      sub: 'Mean active order value (excludes cancelled & pending payment)',
      icon: ChartNoAxesCombined,
      tone: 'pink',
    },
    {
      label: 'Unique Customers',
      value: uniqueCustomers,
      sub: 'Distinct user IDs (phone fallback)',
      icon: Users,
      tone: 'blue',
    },
  ];

  const inventoryStats = [
    {
      label: 'Total Products',
      value: inventory.totalProducts ?? 0,
      tone: 'text-slate-900',
    },
    {
      label: 'Total Stock Units',
      value: inventory.totalStockUnits ?? 0,
      tone: 'text-brand-700',
    },
    {
      label: 'Stock Catalog Value',
      value: formatINR(inventory.totalInventoryValue ?? 0),
      tone: 'text-slate-900',
    },
    {
      label: 'In Stock',
      value: inventory.inStockCount ?? 0,
      tone: 'text-emerald-600',
    },
    {
      label: 'Low Stock',
      value: inventory.lowStockCount ?? 0,
      tone: 'text-amber-600',
    },
    {
      label: 'Out of Stock',
      value: inventory.outOfStockCount ?? 0,
      tone: 'text-rose-600',
    },
  ];

  return (
    <div className="min-h-full bg-[#F7FBFE]">
      <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-brand-700 border border-sky-100 inline-flex items-center gap-1.5 mb-1.5">
              <ChartNoAxesCombined className="w-3.5 h-3.5 text-pink-500" />
              QuickKart Analytics
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
              Store Analytics
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Order value trends, customer activity, product demand, and stock health.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="flex items-center gap-2 text-xs bg-sky-50/70 hover:bg-sky-100/80 border border-sky-200 rounded-xl px-4 py-2.5 text-brand-800 font-semibold transition disabled:opacity-60 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-600 ${loading ? 'animate-spin' : ''}`} />
            {loading
              ? 'Refreshing...'
              : lastUpdated
                ? `Refresh (${lastUpdated.toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })})`
                : 'Refresh analytics'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-sm text-rose-900"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
              <CloudOff className="w-5 h-5 text-rose-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold">Unable to load analytics</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
            <button
              type="button"
              onClick={loadAnalytics}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 transition disabled:opacity-60 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Try again
            </button>
          </div>
        )}

        {(summary?.orderValueNote || summary?.verifiedPaidRevenueNote) && (
          <div className="bg-gradient-to-r from-[#E6F7FD] to-[#FFF0FB] border border-sky-200/80 rounded-2xl px-4 py-3 space-y-2">
            {summary?.orderValueNote && (
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 border border-sky-100 flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4 text-brand-600" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Order value notice: </span>
                  {summary.orderValueNote}
                </p>
              </div>
            )}
            {summary?.verifiedPaidRevenueNote && (
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 border border-sky-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Verified paid revenue notice: </span>
                  {summary.verifiedPaidRevenueNote}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {kpiCards.map((card) => (
            <KpiCard key={card.label} {...card} loading={isInitialLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <DailyOrderTrendsChart trends={dailyOrderValueTrends} loading={isInitialLoading} />
          <OrdersByStatusCard
            ordersByStatus={ordersByStatus}
            totalOrders={totalOrders}
            loading={isInitialLoading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <TopProductsCard topProducts={topProducts} loading={isInitialLoading} />
          <CategoryDistributionCard
            categories={categoryDistribution}
            loading={isInitialLoading}
          />
        </div>

        <div className="bg-white rounded-3xl border border-sky-100 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 font-display text-base flex items-center gap-2">
                <Boxes className="w-4 h-4 text-brand-500" />
                Inventory Overview
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current stock totals and threshold-based inventory health
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {inventoryStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                {isInitialLoading ? (
                  <div className="h-7 w-16 mt-2 rounded bg-slate-200/70 animate-pulse" />
                ) : (
                  <p className={`text-xl font-bold font-display mt-1 ${stat.tone}`}>
                    {stat.value}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <StockAlertList
            title="Low-Stock Products"
            subtitle="Products at or below their low-stock threshold"
            products={lowStockProducts}
            emptyMessage="All products are above their low-stock thresholds."
            variant="low"
            loading={isInitialLoading}
          />
          <StockAlertList
            title="Out-of-Stock Products"
            subtitle="Products with zero stock quantity available"
            products={outOfStockProducts}
            emptyMessage="No products are currently out of stock."
            variant="out"
            loading={isInitialLoading}
          />
        </div>
      </div>
    </div>
  );
}
