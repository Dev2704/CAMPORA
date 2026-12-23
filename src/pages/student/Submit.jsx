import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Heading, Field } from "../../components/ui";
import FileUploader from "../../components/FileUploader";
import { useNotice } from "../../context/NotificationContext";
import { Link } from "react-router-dom";
import { useDebounce } from "../../hooks/useDebounce";
import { buildings, floors, rooms } from "../../data/constants";
import { api } from "../../services/api";
export default function Submit() {
  const {
    register,
    setValue,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();
  const nav = useNavigate(),
    { alert, refresh } = useNotice(),
    [files, setFiles] = useState([]),
    [progress, setProgress] = useState(0);
  const description = watch("description", ""),
    debounced = useDebounce(description),
    [matches, setMatches] = useState([]);
  const building = watch("building", ""),
    floor = watch("floor", "");
  useEffect(() => {
    let current = true;
    setMatches([]);
    if (description === debounced && debounced.trim().length >= 15)
      api("POST", "/complaints/duplicate-check", { description: debounced })
        .then((rows) => {
          if (current) setMatches(rows);
        })
        .catch((e) => {
          if (current) alert(e.message, true);
        });
    return () => {
      current = false;
    };
  }, [description, debounced, alert]);
  async function submit({ title, description, building, floor, room }) {
    try {
      const ticket = await api(
        "POST",
        "/complaints",
        {
          title: title.trim(),
          description: description.trim(),
          building,
          floor,
          room,
          files,
        },
        {},
        setProgress,
      );
      await refresh();
      nav("/success/" + ticket.id);
    } catch (e) {
      alert(e.message, true);
    }
  }
  return (
    <>
      <Heading
        title="Submit complaint"
        subtitle="Tell the campus service desk what happened and where."
      />
      <form
        className="panel formstack"
        noValidate
        onSubmit={handleSubmit(submit)}
      >
        <Field label="Title" error={errors.title?.message}>
          <input
            maxLength={80}
            placeholder="e.g. Projector loses HDMI signal"
            {...register("title", {
              validate: (value) => !!value.trim() || "Enter a complaint title.",
            })}
          />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <textarea
            rows={5}
            placeholder="e.g. The projector in Lab 204 loses its HDMI signal during class."
            {...register("description", {
              validate: (v) =>
                v.trim().length >= 20 ||
                "Describe the issue in at least 20 characters.",
            })}
          />
        </Field>
        {matches.length > 0 && (
          <aside className="match">
            <strong>Similar requests you already reported</strong>
            {matches.map((t) => (
              <p key={t.id}>
                <Link to={"/tickets/" + t.id}>{t.title}</Link> (
                {Math.round(t.score * 100)}%)
              </p>
            ))}
          </aside>
        )}
        <section>
          <h2>Location</h2>
          <div className="formgrid three">
            <Field label="Building" error={errors.building?.message}>
              <select
                {...register("building", {
                  required: "Choose a building.",
                  onChange: () => {
                    setValue("floor", "");
                    setValue("room", "");
                  },
                })}
              >
                <option value="">Select building</option>
                {buildings.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="Floor" error={errors.floor?.message}>
              <select
                disabled={!building}
                {...register("floor", {
                  required: "Choose a floor.",
                  onChange: () => setValue("room", ""),
                })}
              >
                <option value="">Select floor</option>
                {floors.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field label="Room" error={errors.room?.message}>
              <select
                disabled={!building || !floor}
                {...register("room", { required: "Choose a room." })}
              >
                <option value="">Select room</option>
                {rooms(building, floor).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
        </section>
        <section>
          <h2>Evidence (optional)</h2>
          <FileUploader files={files} setFiles={setFiles} />
        </section>
        {isSubmitting && (
          <progress
            max={100}
            value={progress}
            aria-label="Submission progress"
          />
        )}
        <div>
          <button className="primary" disabled={isSubmitting}>
            {isSubmitting ? "Submitting…" : "Submit complaint"}
          </button>
        </div>
      </form>
    </>
  );
}
