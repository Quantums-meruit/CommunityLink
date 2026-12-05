import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import ResourceCard from "../../components/common/ResourceCard";
import { EmptyState, ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function BusinessListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadBusinesses() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/businesses", {
          params: {
            page,
            limit: 9,
            ...(activeSearch ? { search: activeSearch } : {}),
            ...(activeCategory ? { category: activeCategory } : {}),
          },
        });
        const payload = unwrapData(response);
        const businesses = Array.isArray(payload)
          ? payload
          : payload.items || payload.businesses || [];

        if (active) {
          setItems(businesses);
          setHasNextPage(
            payload.pagination
              ? page < payload.pagination.pages
              : businesses.length === 9
          );
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBusinesses();
    return () => {
      active = false;
    };
  }, [page, activeSearch, activeCategory]);

  function searchBusinesses(event) {
    event.preventDefault();
    setPage(1);
    setActiveSearch(search.trim());
    setActiveCategory(category.trim());
  }

  return (
    <section aria-labelledby="business-directory-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">DISCOVER</p>
          <h1 id="business-directory-title">Business directory</h1>
          <p>Explore businesses and services shared by the community.</p>
        </div>
        <Link className="button button-primary" to="/businesses/create">
          Submit a business
        </Link>
      </div>

      <form className="search-bar business-search" onSubmit={searchBusinesses}>
        <label className="sr-only" htmlFor="business-search">
          Search businesses
        </label>
        <input
          id="business-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search business names and descriptions"
        />
        <label className="sr-only" htmlFor="business-category">
          Filter by category
        </label>
        <input
          id="business-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          placeholder="Category"
        />
        <button className="button button-dark" type="submit">
          Search
        </button>
      </form>

      <ErrorMessage>{error}</ErrorMessage>

      {loading ? (
        <Loading />
      ) : items.length ? (
        <>
          <div className="card-grid">
            {items.map((business) => (
              <ResourceCard
                key={business._id || business.id}
                item={business}
                type="businesses"
              />
            ))}
          </div>
          <nav className="pagination" aria-label="Business directory pages">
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
        </>
      ) : (
        <EmptyState
          title="No businesses found"
          text="Try another search or category, or check back later."
        />
      )}
    </section>
  );
}
