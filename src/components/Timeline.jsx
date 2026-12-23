import React from "react";
import StatusBadge from "./StatusBadge";
import { time } from "../utils/format";
export default function Timeline({ items }) {
  return (
    <ol className="timeline">
      {items.map((h, i) => (
        <li key={i}>
          <StatusBadge value={h.status} />
          <small>
            {time(h.at)} · {h.actor}
          </small>
          <p>{h.remarks}</p>
        </li>
      ))}
    </ol>
  );
}
