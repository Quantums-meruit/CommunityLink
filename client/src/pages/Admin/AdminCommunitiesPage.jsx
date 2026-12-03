import { useEffect, useState } from "react";
import api from "../../services/api";
import { EmptyState, ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function AdminCommunitiesPage() {
  const [communities, setCommunities] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyCommunityId, setBusyCommunityId] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;

    async function loadCommunities() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/communities", {
          params: { page, limit: 10 },
        });
        const result = unwrapData(response);

        if (isCurrentRequest) {
          setCommunities(Array.isArray(result.items) ? result.items : []);
          setPages(result.pagination?.pages || 1);
        }
      } catch (requestError) {
        if (isCurrentRequest) {
          setError(requestError.message);
        }
      } finally {
        if (isCurrentRequest) {
          setLoading(false);
        }
      }
    }

    loadCommunities();
    return () => {
      isCurrentRequest = false;
    };
  }, [page, refreshKey]);

  async function updateCommunityStatus(community) {
    const nextStatus =
      community.status === "suspended" ? "active" : "suspended";

    if (
      !window.confirm(
        nextStatus === "suspended"
          ? `Suspend ${community.name}? Members will lose access until it is reactivated.`
          : `Reactivate ${community.name}? Members will be able to access it again.`,
      )
    ) {
      return;
    }

    setBusyCommunityId(community._id);
    setError("");

    try {
      await api.patch(`/admin/communities/${community._id}/status`, {
        status: nextStatus,
      });
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyCommunityId("");
    }
  }

  return (
    <section aria-labelledby="admin-communities-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1 id="admin-communities-title">Community safety</h1>
          <p>
            Review community status and restore access after an appeal or
            follow-up review.
          </p>
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {error && (
        <button
          className="button button-primary"
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
        >
          Refresh communities
        </button>
      )}

      {loading ? (
        <Loading />
      ) : communities.length ? (
        <>
          <div className="card-grid">
            {communities.map((community) => (
              <article className="resource-card" key={community._id}>
                <div className="card-meta">
                  <span>{community.category}</span>
                  <span>{community.status}</span>
                </div>
                <h2>{community.name}</h2>
                <p>{community.description}</p>
                <p>
                  Owner: {community.owner?.name || "Unknown"}
                  {community.owner?.email ? ` (${community.owner.email})` : ""}
                </p>
                <button
                  className={
                    community.status === "suspended"
                      ? "button button-primary"
                      : "button button-dark"
                  }
                  type="button"
                  disabled={busyCommunityId === community._id}
                  onClick={() => updateCommunityStatus(community)}
                >
                  {busyCommunityId === community._id
                    ? "Saving…"
                    : community.status === "suspended"
                      ? "Reactivate community"
                      : "Suspend community"}
                </button>
              </article>
            ))}
          </div>
          <div className="pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
            >
              Previous
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((currentPage) => currentPage + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <EmptyState
          title="No communities found"
          text="There are no communities to review."
        />
      )}
    </section>
  );
}
