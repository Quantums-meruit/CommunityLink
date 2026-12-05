import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { ErrorMessage } from "../../components/common/Feedback";

const initialValues = {
  name: "",
  description: "",
  category: "",
  location: "",
  contactEmail: "",
  phone: "",
  website: "",
};

export default function BusinessSubmissionPage() {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  function updateField(event) {
    setValues((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await api.post("/businesses", values);
      setSubmitted(true);
      setValues(initialValues);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <section className="form-panel" aria-labelledby="business-submitted-title">
        <p className="eyebrow">COMMUNITYLINK</p>
        <h1 id="business-submitted-title">Listing submitted</h1>
        <p className="alert alert-success" role="status">
          Thanks for sharing your business. It is pending administrator approval
          and will appear in the public directory once approved.
        </p>
        <Link className="button button-dark" to="/businesses">
          Return to the business directory
        </Link>
      </section>
    );
  }

  return (
    <section className="form-panel" aria-labelledby="business-submission-title">
      <p className="eyebrow">COMMUNITYLINK</p>
      <h1 id="business-submission-title">Submit a business listing</h1>
      <p>
        Your listing will be reviewed before it appears in the public directory.
      </p>
      <form onSubmit={submit}>
        <ErrorMessage>{error}</ErrorMessage>
        <label className="field">
          Business name
          <input
            name="name"
            value={values.name}
            onChange={updateField}
            maxLength={160}
            required
          />
        </label>
        <label className="field">
          Description
          <textarea
            name="description"
            value={values.description}
            onChange={updateField}
            rows={5}
            maxLength={3000}
            required
          />
        </label>
        <label className="field">
          Category
          <input
            name="category"
            value={values.category}
            onChange={updateField}
            maxLength={100}
            placeholder="For example, Food or Home services"
            required
          />
        </label>
        <label className="field">
          Location
          <input
            name="location"
            value={values.location}
            onChange={updateField}
            maxLength={160}
          />
        </label>
        <label className="field">
          Contact email
          <input
            name="contactEmail"
            type="email"
            value={values.contactEmail}
            onChange={updateField}
            maxLength={254}
          />
        </label>
        <label className="field">
          Phone
          <input
            name="phone"
            type="tel"
            value={values.phone}
            onChange={updateField}
            maxLength={40}
          />
        </label>
        <label className="field">
          Website
          <input
            name="website"
            type="url"
            value={values.website}
            onChange={updateField}
            maxLength={2048}
            placeholder="https://example.com"
          />
        </label>
        <button className="button button-primary" disabled={busy}>
          {busy ? "Submitting…" : "Submit for approval"}
        </button>
      </form>
    </section>
  );
}
