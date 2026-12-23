import React, { useEffect, useRef } from "react";
import {
  Inbox,
  X,
  Landmark,
  PlugZap,
  Droplets,
  Wifi,
  Monitor,
  Brush,
  Armchair,
  Building2,
  Layers,
} from "lucide-react";
export const catIcons = {
  Electrical: PlugZap,
  Plumbing: Droplets,
  "IT/Network": Wifi,
  "Classroom Equipment": Monitor,
  Housekeeping: Brush,
  Furniture: Armchair,
  Hostel: Building2,
  Other: Layers,
};
export function Logo() {
  return (
    <span className="brand">
      <span className="brandmark">
        <Landmark size={24} />
      </span>
      CAMPORA
    </span>
  );
}
export function Loading() {
  return (
    <div className="skeleton" role="status" aria-label="Loading content">
      <i />
      <i />
      <i />
    </div>
  );
}
export function Empty({ title = "No tickets found", children }) {
  return (
    <div className="empty">
      <Inbox />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function Result({ resource, children }) {
  if (resource.error)
    return (
      <div className="panel" role="alert">
        {resource.error} <button onClick={resource.refresh}>Retry</button>
      </div>
    );
  return resource.data === null ? <Loading /> : children(resource.data);
}
export function Heading({ title, subtitle, action }) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small role="alert">{error}</small>}
    </label>
  );
}
export function Modal({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current,
      old = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      old?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button
          type="button"
          className="iconbtn"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
