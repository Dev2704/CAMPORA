import React from "react";
export default function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="stat">
      <span>
        {label}
        {Icon && <Icon size={18} />}
      </span>
      <strong>{value}</strong>
    </div>
  );
}
