import { useState } from "react";
import api from "../../services/api";
import { ErrorMessage } from "./Feedback";

const REASONS = [
  "Adult or explicit content",
  "Harassment or hate speech",
  "Spam or misleading content",
  "Other",
];

export default function ReportContent({ targetType, targetId, targetLabel }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submitReport(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await api.post("/reports", { targetType, targetId, reason, details });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return <p role="status">Thanks. Your report was sent for review.</p>;
  }

  return (
    <details className="report-content">
      <summary>Report {targetLabel}</summary>
      <form className="report-content-form" onSubmit={submitReport}>
        <label className="field">
          Reason
          <select
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          >
            {REASONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Details (optional)
          <textarea
            rows="3"
            maxLength="2000"
            value={details}
            onChange={(event) => setDetails(event.target.value)}
          />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <button
          className="button button-dark"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Sending report…" : "Send report"}
        </button>
      </form>
    </details>
  );
}
