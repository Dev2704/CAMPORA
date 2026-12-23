import { normalizeEmail, validateCollegeEmail } from "../../utils/collegeEmail";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useResource } from "../../hooks/useTickets";
import { api } from "../../services/api";
import { useNotice } from "../../context/NotificationContext";
import { roles, categories } from "../../data/constants";
import { Heading, Result, Modal, Field } from "../../components/ui";
function Editor({ item, isUsers, depts, close, refresh }) {
  const {
      register,
      handleSubmit,
      watch,
      formState: { errors, isSubmitting },
    } = useForm({
      shouldUnregister: true,
      defaultValues: { role: "user", active: true, categories: [], ...item },
    }),
    { alert } = useNotice(),
    [err, setErr] = useState("");
  async function submit(data) {
    try {
      await api(
        item.id ? "PUT" : "POST",
        "/admin/" +
          (isUsers ? "users" : "departments") +
          (item.id ? "/" + item.id : ""),
        { ...data, ...(!isUsers ? { categories: data.categories || [] } : {}) },
      );
      alert("Changes saved.");
      close();
      refresh();
    } catch (e) {
      setErr(e.message);
    }
  }
  return (
    <Modal
      title={(item.id ? "Edit " : "Add ") + (isUsers ? "user" : "department")}
      onClose={close}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <Field label="Name" error={errors.name?.message}>
          <input {...register("name", { required: "Enter a name." })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input
            type="email"
            {...register("email", {
              required: "Enter an email.",
              setValueAs: normalizeEmail,
              validate: (value, form) =>
                !isUsers ||
                form.role !== "user" ||
                (item.role === "user" &&
                  normalizeEmail(item.email) === value) ||
                validateCollegeEmail(value),
              pattern: {
                value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
                message: "Enter a valid email.",
              },
            })}
          />
        </Field>
        {isUsers ? (
          <>
            <Field label="Role">
              <select {...register("role", { deps: ["email"] })}>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            {watch("role") === "user" &&
              (!item.id || item.role !== "user" || item.collegeId) && (
                <Field label="College ID" error={errors.collegeId?.message}>
                  <input
                    {...register("collegeId", {
                      required: "Enter a unique college ID.",
                    })}
                  />
                </Field>
              )}
            {watch("role") === "staff" && (
              <Field label="Department" error={errors.departmentId?.message}>
                <select
                  {...register("departmentId", {
                    required: "Select a department.",
                  })}
                >
                  <option value="">Choose department</option>
                  {depts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field
              label={item.id ? "New password (optional)" : "Password"}
              error={errors.password?.message}
            >
              <input
                type="password"
                {...register("password", {
                  required: item.id ? false : "Enter a password.",
                  minLength: {
                    value: 8,
                    message: "Use at least 8 characters.",
                  },
                })}
              />
            </Field>
            <label className="check">
              <input type="checkbox" {...register("active")} />
              Active user
            </label>
          </>
        ) : (
          <fieldset>
            <legend>Categories handled</legend>
            {categories.map((c) => (
              <label key={c} className="check">
                <input type="checkbox" value={c} {...register("categories")} />
                {c}
              </label>
            ))}
          </fieldset>
        )}
        {err && (
          <p role="alert" className="error">
            {err}
          </p>
        )}
        <button className="primary" disabled={isSubmitting}>
          Save changes
        </button>
      </form>
    </Modal>
  );
}
export default function Management({ type }) {
  const isUsers = type === "users",
    r = useResource("/admin/" + type),
    depts = useResource(isUsers ? "/admin/departments" : null),
    [item, edit] = useState(null);
  return (
    <>
      <Heading
        title={isUsers ? "User management" : "Department management"}
        action={
          <button className="primary" onClick={() => edit({})}>
            Add {isUsers ? "user" : "department"}
          </button>
        }
      />
      <Result resource={r}>
        {(rows) => (
          <div className="panel nopad scrolltable">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>{isUsers ? "Role" : "Categories handled"}</th>
                  {isUsers && <th>Status</th>}
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td>{v.name}</td>
                    <td>{v.email}</td>
                    <td>
                      {isUsers
                        ? v.role
                        : v.categories.join(", ") || "None assigned"}
                    </td>
                    {isUsers && <td>{v.active ? "Active" : "Inactive"}</td>}
                    <td>
                      <button onClick={() => edit(v)}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Result>
      {item && (
        <Editor
          item={item}
          isUsers={isUsers}
          depts={depts.data || []}
          close={() => edit(null)}
          refresh={r.refresh}
        />
      )}
    </>
  );
}
