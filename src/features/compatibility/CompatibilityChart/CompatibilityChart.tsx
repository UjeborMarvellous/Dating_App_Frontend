
import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

interface CompatibilityChartProps {
  data: { subject: string; value: number; fullMark: number }[];
}

export const CompatibilityChart: React.FC<CompatibilityChartProps> = ({ data }) => {
  return (
    <div className="w-full h-64 relative min-h-[256px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
          <PolarGrid stroke="#44403c" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#a8a29e', fontSize: 11, fontWeight: 500 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          
          <Tooltip 
            contentStyle={{ backgroundColor: '#1c1917', borderColor: '#44403c', color: '#e7e5e4', fontSize: '12px' }}
            itemStyle={{ color: '#fbbf24' }}
            formatter={(value: number) => [`${value}%`, 'Match']}
          />

          <Radar
            name="Match-Qualität"
            dataKey="value"
            stroke="#fbbf24" 
            strokeWidth={2}
            fill="#fbbf24"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
      
      {/* Center Label (Optional) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-1 h-1 bg-stone-700 rounded-full opacity-50" />
      </div>
    </div>
  );
};
