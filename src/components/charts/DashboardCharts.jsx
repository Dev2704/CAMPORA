import React from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
const colors = [
  "#747e90",
  "#5077a5",
  "#776495",
  "#d1943c",
  "#568169",
  "#265242",
  "#b44330",
];
function Graph({ title, children }) {
  return (
    <section className="panel graph">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function Bars({ title, data }) {
  return (
    <Graph title={title}>
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={data} layout="vertical" margin={{ left: 6, right: 18 }}>
          <CartesianGrid horizontal={false} stroke="#ece9e3" />
          <XAxis type="number" allowDecimals={false} fontSize={12} />
          <YAxis
            type="category"
            dataKey="name"
            width={132}
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <Tooltip />
          <Bar
            dataKey="value"
            name="Complaints"
            fill="#304f75"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </Graph>
  );
}
export default function Charts({ m }) {
  return (
    <div className="chartgrid">
      <Graph title="Complaints by status">
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie
              data={m.byStatus}
              innerRadius={48}
              outerRadius={80}
              dataKey="value"
              nameKey="name"
            >
              {m.byStatus.map((r, i) => (
                <Cell key={r.name} fill={colors[i]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="legend">
          {m.byStatus.map((r, i) => (
            <span key={r.name}>
              <i style={{ background: colors[i] }} />
              {r.name} · {r.value}
            </span>
          ))}
        </div>
      </Graph>
      <Bars title="Complaints by category" data={m.byCategory} />
      <Bars title="Complaints by building" data={m.byBuilding} />
      <Graph title="30-day complaint trend">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={m.trend} margin={{ right: 20 }}>
            <CartesianGrid stroke="#ece9e3" />
            <XAxis dataKey="name" minTickGap={25} fontSize={12} />
            <YAxis width={28} allowDecimals={false} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="value"
              name="Complaints"
              stroke="#ab402a"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Graph>
    </div>
  );
}
