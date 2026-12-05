import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import { ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function BusinessDetailsPage() {
  const { id } = useParams();
  const [business, setBusiness] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBusiness() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(`/businesses/${id}`);
        const payload = unwrapData(response);
        if (active) {
          setBusiness(payload.business || payload.item || null);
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

    loadBusiness();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorMessage>{error}</ErrorMessage>;
  }

  if (!business) {
    return <ErrorMessage>Business listing not found.</ErrorMessage>;
  }

  let websiteUrl = "";
  try {
    const parsedUrl = new URL(business.website);
    if (["http:", "https:"].includes(parsedUrl.protocol)) {
      websiteUrl = parsedUrl.href;
    }
  } catch {
    websiteUrl = "";
  }

  return (
    <article className="detail-panel">
      <p className="eyebrow">COMMUNITYLINK / BUSINESS</p>
      <h1>{business.name}</h1>
      <p className="detail-meta">
        {business.category}
        {business.location ? ` · ${business.location}` : ""}
      </p>
      <p className="detail-description">{business.description}</p>
      <dl className="business-contact">
        {business.contactEmail && (
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${business.contactEmail}`}>
                {business.contactEmail}
              </a>
            </dd>
          </div>
        )}
        {business.phone && (
          <div>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${business.phone}`}>{business.phone}</a>
            </dd>
          </div>
        )}
        {websiteUrl && (
          <div>
            <dt>Website</dt>
            <dd>
              <a href={websiteUrl} target="_blank" rel="noreferrer">
                Visit business website
              </a>
            </dd>
          </div>
        )}
      </dl>
      <Link to="/businesses">Back to the business directory</Link>
    </article>
  );
}
