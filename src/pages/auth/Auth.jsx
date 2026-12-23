import { normalizeEmail, validateCollegeEmail } from "../../utils/collegeEmail";
import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Logo, Field } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { demos, destination } from "../../data/constants";
import { USE_MOCK } from "../../services/api";
export default function Auth({ registering = false }) {
  const {
      register,
      handleSubmit,
      formState: { errors },
    } = useForm({ shouldUnregister: true }),
    { authenticate } = useAuth(),
    nav = useNavigate(),
    loc = useLocation(),
    [busy, set] = useState(false),
    [error, fail] = useState("");
  async function enter(body) {
    if (!registering && body.identifier) {
      const id = body.identifier.trim();
      body = {
        password: body.password,
        ...(id.includes("@") ? { email: id } : { collegeId: id }),
      };
    }
    if (registering) body = { ...body, role: "user" };
    set(true);
    fail("");
    try {
      const u = await authenticate(registering ? "register" : "login", body);
      const target = loc.state?.from;
      const allowed =
        target &&
        (!target.startsWith("/admin") || u.role === "admin") &&
        (!target.startsWith("/staff") || u.role === "staff") &&
        (!["/submit", "/home", "/success"].some((path) =>
          target.startsWith(path),
        ) ||
          u.role === "user");
      nav(allowed ? target : destination(u.role), { replace: true });
    } catch (e) {
      fail(e.message);
    } finally {
      set(false);
    }
  }
  return (
    <div className="authpage">
      <div className="authart">
        <div className="authintro">
          <Link to="/">
            <Logo />
          </Link>
          <h1>
            Report. Track.
            <br />
            <em>Resolve.</em>
          </h1>
        </div>
        <div className="authcampus" aria-hidden="true" />
      </div>
      <div className="authwrap">
        <Link className="backlink" to="/">
          Campus overview
        </Link>
        <h1>{registering ? "Create an account" : "Welcome back"}</h1>
        <p>
          {registering
            ? "Join your campus service desk."
            : "Log in to your campus workspace."}
        </p>
        <form onSubmit={handleSubmit(enter)} noValidate>
          {registering && (
            <Field label="Full name" error={errors.name?.message}>
              <input
                autoComplete="name"
                {...register("name", { required: "Enter your name." })}
              />
            </Field>
          )}
          {!registering ? (
            <Field
              label="College ID or email"
              error={errors.identifier?.message}
            >
              <input
                autoComplete="username"
                {...register("identifier", {
                  required: "Enter your college ID or email.",
                })}
              />
            </Field>
          ) : (
            <Field label="College email" error={errors.email?.message}>
              <input
                type="email"
                autoComplete="email"
                placeholder="name@indoreinstitute.com"
                {...register("email", {
                  required: "Enter your email.",
                  setValueAs: normalizeEmail,
                  validate: validateCollegeEmail,
                })}
              />
            </Field>
          )}
          <Field label="Password" error={errors.password?.message}>
            <input
              type="password"
              autoComplete={registering ? "new-password" : "current-password"}
              {...register("password", {
                required: "Enter your password.",
                minLength: {
                  value: registering ? 8 : 1,
                  message: "Use at least eight characters.",
                },
              })}
            />
          </Field>
          {registering && (
            <Field label="Phone" error={errors.phone?.message}>
              <input
                type="tel"
                {...register("phone", {
                  required: "Enter your phone number.",
                  pattern: {
                    value: /^[+\d\s()-]{7,18}$/,
                    message: "Enter a valid phone number.",
                  },
                })}
              />
            </Field>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary btn full" disabled={busy}>
            {busy ? "Please wait…" : registering ? "Register" : "Log in"}
          </button>
        </form>
        <p>
          {registering ? "Already registered?" : "New here?"}{" "}
          <Link to={registering ? "/login" : "/register"}>
            {registering ? "Log in" : "Create an account"}
          </Link>
        </p>
        {!registering && USE_MOCK && (
          <section className="demo">
            <h2>Demo login</h2>
            <p>Choose a role to explore its workspace.</p>
            <div className="demogrid">
              {Object.entries(demos).map(([r, email]) => (
                <button
                  disabled={busy}
                  key={r}
                  onClick={() =>
                    enter({
                      ...(r === "user"
                        ? { collegeId: "CAMP-1001" }
                        : { email }),
                      password: "Campus2026!",
                    })
                  }
                >
                  {r}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
