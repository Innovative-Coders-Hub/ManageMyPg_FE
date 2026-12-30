import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from 'recharts'

export default function MonthlyExpenseChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 800 }}
          dy={8}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 800 }}
        />
        <Tooltip
          cursor={{ fill: '#F8FAFC' }}
          contentStyle={{
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            textTransform: 'uppercase',
            fontSize: '10px',
            fontWeight: '900'
          }}
        />
        <Bar dataKey="amount" radius={[6, 6, 0, 0]} barSize={28}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={index === data.length - 1 ? '#4F46E5' : '#CBD5E1'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
