import React from "react";
import { Link } from "react-router-dom";
import { catIcons } from "./ui";
import StatusBadge from "./StatusBadge";
import { overdue } from "../utils/overdue";
import { MapPin, ChevronRight } from "lucide-react";
export default function TicketCard({ t, to }) {
  const Icon = catIcons[t.category];
  return (
    <Link className="ticketrow" to={to || "/tickets/" + t.id}>
      <span className={"tile cat" + Object.keys(catIcons).indexOf(t.category)}>
        <Icon size={20} />
      </span>
      <div className="tickettext">
        <strong>{t.title}</strong>
        <span className="location">
          <MapPin size={13} />
          {t.building
            ? [t.building, t.room].filter(Boolean).join(" · ")
            : "Campus service desk"}
        </span>
      </div>
      <div className="rowbadges">
        <StatusBadge value={t.status} />
        {!to && overdue(t) && <span className="badge urgent">Overdue</span>}
      </div>
      <ChevronRight size={17} />
    </Link>
  );
}
