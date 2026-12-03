import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { EmptyState, ErrorMessage, Loading } from "./Feedback";

// Many endpoints return the same envelope: { success: true, data: { ... } }.
// This helper makes the list pages resilient to both the wrapped API format and
// legacy direct-array responses, so the same generic component can power many
// resource types without duplication.
const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function ResourceList({
  title,
  endpoint,
  type,
  description,
  createPath,
  selectedId = "",
  detail = null,
  filters = true,
}) {
  // Shared list state: the component is generic enough to render communities,
  // events, businesses, opportunities, and other resource collections.
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  async function load() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(endpoint, {
        params: {
          page,
          limit: 9,
          ...(search ? { search } : {}),
        },
      });

      const payload = unwrapData(response);
      const nextItems = Array.isArray(payload)
        ? payload
        : payload.items ||
          payload.communities ||
          payload.businesses ||
          payload.opportunities ||
          payload.events ||
          payload.applications ||
          payload.notifications ||
          [];

      setItems(nextItems);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Re-fetch whenever the route changes or page number changes. This keeps the
    // list in sync with the backend data without the component needing custom
    // logic per resource type.
    load();
  }, [endpoint, page]);

  return (
    <section aria-labelledby="resource-list-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">DISCOVER</p>
          <h1 id="resource-list-title">{title}</h1>
          <p>{description}</p>
        </div>
        {createPath && (
          <Link className="button button-primary" to={createPath}>
            Create new
          </Link>
        )}
      </div>

      {filters && (
        <form
          className="search-bar"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <label className="sr-only" htmlFor="resource-search">
            Search {title.toLowerCase()}
          </label>
          <input
            id="resource-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}…`}
          />
          <button className="button button-dark" type="submit">
            Search
          </button>
        </form>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {loading ? (
        <Loading />
      ) : items.length ? (
        <>
          <div className={`resource-browser${selectedId ? " has-selection" : ""}`}>
            <div className="resource-browser-list">
              <div className="resource-browser-rows">
                {items.map((item) => {
                  const id = item._id || item.id;
                  const itemTitle = item.name || item.title || "Untitled";
                  const summary =
                    item.description || item.content || item.message || "";

                  return (
                    <Link
                      className="resource-browser-row"
                      key={id}
                      to={`/${type}/${id}`}
                      aria-current={String(selectedId) === String(id) ? "page" : undefined}
                    >
                      <span className="resource-browser-row-meta">
                        <span>{item.category || type}</span>
                        {item.status && <span>{item.status}</span>}
                      </span>
                      <strong>{itemTitle}</strong>
                      {summary && <span className="resource-browser-row-summary">{summary}</span>}
                      <span className="resource-browser-row-foot">
                        {item.location || item.organization || item.venue || "CommunityLink"}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="pagination">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((x) => x - 1)}
                >
                  Previous
                </button>
                <span>Page {page}</span>
                <button
                  type="button"
                  disabled={items.length < 9}
                  onClick={() => setPage((x) => x + 1)}
                >
                  Next
                </button>
              </div>
            </div>
            <div className="resource-browser-content">
              {selectedId && (
                <Link className="resource-browser-back" to={`/${type}`}>
                  ← Back to {title.toLowerCase()}
                </Link>
              )}
              {detail || (
                <div className="resource-browser-placeholder">
                  <span className="resource-browser-placeholder-mark" aria-hidden="true">
                    {title.slice(0, 1)}
                  </span>
                  <h2>Select an item</h2>
                  <p>Choose an item from the list to see its details here.</p>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          title={`No ${title.toLowerCase()} found`}
          text="Try another search or check back later."
        />
      )}
    </section>
  );
}
