import React from "react";
export default function PriorityBadge({ value }) {
  if (!value) return <span className="badge submitted">Awaiting priority</span>;
  return <span className={"badge " + value.toLowerCase()}>{value}</span>;
}
