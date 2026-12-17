import Form from "next/form";
import { field, primaryButton } from "@/lib/styles.js";


export default function SearchForm({ branch, category, text }) {
  return (
    <Form action={`/branches/${branch}`} role="search" className="flex gap-2">
      {category !== branch && (
        <input type="hidden" name="category" value={category} />
      )}
      <label htmlFor="search" className="sr-only ">
        Αναζήτηση σε τίτλο ή περιεχόμενο
      </label>
      <input
        id="search"
        type="search"
        name="q"
        defaultValue={text}
        placeholder="Τίτλος ή περιεχόμενο"
        className={field}
      />
      <button
        type="submit"
        className={`${primaryButton} shrink-0 cursor-pointer`}
      >
        Αναζήτηση
      </button>
    </Form>
  );
}
