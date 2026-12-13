"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatCompact, formatDay, formatMoney, STATUS_LABEL, type Overview } from "@/lib/domain"

const grid = "oklch(0.78 0.02 255 / 0.16)"
const tick = "oklch(0.74 0.02 255)"
const brass = "oklch(0.8 0.11 84)"

export function RevenueChart({ data }: { data: Overview["series"] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tick={{ fill: tick, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={formatCompact}
            tick={{ fill: tick, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            formatter={(value) => formatMoney(Number(value))}
            labelFormatter={(label) => formatDay(String(label))}
            contentStyle={{
              background: "oklch(0.225 0.016 255)",
              border: "1px solid oklch(0.78 0.02 255 / 0.18)",
              borderRadius: 12,
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke={brass}
            fill="oklch(0.8 0.11 84 / 0.18)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function StatusChart({ data }: { data: Overview["byStatus"] }) {
  const rows = data.map((item) => ({ ...item, label: STATUS_LABEL[item.status] }))
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: tick, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: tick, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={32}
          />
          <Tooltip
            formatter={(value) => [Number(value), "Shipments"]}
            contentStyle={{
              background: "oklch(0.225 0.016 255)",
              border: "1px solid oklch(0.78 0.02 255 / 0.18)",
              borderRadius: 12,
              fontSize: 12,
            }}
          />
          <Bar dataKey="count" name="Shipments" fill={brass} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
