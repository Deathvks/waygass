import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

function CustomTooltip({ active, payload, label, priceUnit }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 text-white text-[10px] py-1 px-2 rounded-lg font-medium">
        <p>{label}</p>
        <p className="text-amber-300">{payload[0].value.toFixed(3)} {priceUnit}</p>
      </div>
    );
  }
  return null;
}

export default React.memo(function StationHistoryChart({ data, strokeColor, priceUnit }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 9, fill: '#94a3b8' }}
          minTickGap={15}
        />
        <YAxis
          domain={['auto', 'auto']}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 9, fill: '#94a3b8' }}
          tickFormatter={(val) => val.toFixed(2)}
        />
        <Tooltip content={<CustomTooltip priceUnit={priceUnit} />} />
        <Line
          type="monotone"
          dataKey="precio"
          stroke={strokeColor}
          strokeWidth={3}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: strokeColor }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
});
