"use client";

import { useActionState } from "react";
import { field, primaryButton } from "@/lib/styles.js";

export default function AuthForm({ action, submitLabel, fields }) {
  const [failure, submit, sending] = useActionState(action, null);

  return (
    <form action={submit} className="grid gap-5">
      {fields.map(({ name, label, hint, ...input }) => (
        <div key={name}>
          <label htmlFor={name} className="mb-2 block font-semibold">
            {label}
          </label>
          <input
            id={name}
            name={name}
            required
            aria-describedby={hint ? `${name}-hint` : undefined}
            defaultValue={failure?.values[name]} // μετά από λάθος μένουν όσα έγραψε
            className={field}
            {...input}
          />
          {hint && (
            <p id={`${name}-hint`} className="mt-2 text-sm text-muted">
              {hint}
            </p>
          )}
        </div>
      ))}
      {failure && (
        <p role="alert" className="font-semibold text-danger">
          {failure.error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className={`${primaryButton} cursor-pointer`}
      >
        {submitLabel}
      </button>
    </form>
  );
}
