import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import { EmptyState, ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function BusinessReviewPage() {
  const [businesses, setBusinesses] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/businesses", {
        params: { page, limit: 50 },
      });
      const payload = unwrapData(response);
      const items = Array.isArray(payload)
        ? payload
        : payload.items || payload.businesses || [];
      setBusinesses(items);
      setHasNextPage(
        payload.pagination
          ? page < payload.pagination.pages
          : items.length === 50
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  async function reviewBusiness(business, status) {
    setBusyId(business._id);
    setError("");
    setMessage("");

    try {
      await api.patch(`/businesses/${business._id}/status`, { status });
      setBusinesses((current) =>
        current.filter((item) => item._id !== business._id)
      );
      setMessage(
        `"${business.name}" was ${status === "approved" ? "approved" : "rejected"}.`
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <section aria-labelledby="business-review-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1 id="business-review-title">Business submissions</h1>
          <p>Review listings before they appear in the public directory.</p>
        </div>
        <button
          className="button button-dark"
          type="button"
          onClick={loadBusinesses}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {message && (
        <p className="alert alert-success" role="status">
          {message}
        </p>
      )}

      {loading ? (
        <Loading />
      ) : businesses.length ? (
        <div className="business-review-list">
          {businesses.map((business) => (
            <article className="panel business-review-card" key={business._id}>
              <div>
                <p className="card-meta">{business.category}</p>
                <h2>{business.name}</h2>
                <p>{business.description}</p>
                <p className="detail-meta">
                  {business.location || "Location not provided"}
                  {business.contactEmail ? ` · ${business.contactEmail}` : ""}
                </p>
              </div>
              <div className="business-review-actions">
                <button
                  className="button button-primary"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => reviewBusiness(business, "approved")}
                >
                  {busyId === business._id ? "Saving…" : "Approve"}
                </button>
                <button
                  className="button button-dark"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => reviewBusiness(business, "rejected")}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No pending business submissions"
          text="New submissions awaiting review will appear here."
        />
      )}
      {!loading && (businesses.length > 0 || page > 1 || hasNextPage) && (
        <nav className="pagination" aria-label="Pending business pages">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <span>Page {page}</span>
          <button
            type="button"
            disabled={!hasNextPage}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
