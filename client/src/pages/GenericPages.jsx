import { useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import api from "../services/api";
import ResourceList from "../components/common/ResourceList";
import ResourceForm from "../components/forms/ResourceForm";
import {
  EmptyState,
  ErrorMessage,
  Loading,
} from "../components/common/Feedback";
import formatDate from "../utils/formatDate";

// This module centralizes the generic CRUD/list patterns for the app's content
// types. Each exported page component provides a resource-specific configuration,
// but all of them share the same list/detail/form behavior and backend contract.
const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export function Communities() {
  return (
    <ResourceList
      title="Communities"
      endpoint="/communities"
      type="communities"
      description="Find a group where you can belong, contribute and grow."
      createPath="/communities/create"
    />
  );
}

export function Events() {
  return (
    <ResourceList
      title="Events"
      endpoint="/events"
      type="events"
      description="Discover activities and experiences happening across your communities."
      createPath="/events/create"
    />
  );
}

export function Businesses() {
  return (
    <ResourceList
      title="Businesses"
      endpoint="/businesses"
      type="businesses"
      description="Explore businesses and services shared by the community."
      createPath="/businesses/create"
    />
  );
}

export function Opportunities() {
  return (
    <ResourceList
      title="Opportunities"
      endpoint="/opportunities"
      type="opportunities"
      description="Find opportunities to learn, contribute and move forward."
      createPath="/opportunities/create"
    />
  );
}

export function CreateCommunity() {
  return (
    <ResourceForm
      title="Create a community"
      endpoint="/communities"
      fields={[
        { name: "name", label: "Community name" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
        { name: "category", label: "Category" },
        {
          name: "visibility",
          label: "Visibility (public or private)",
          required: false,
        },
      ]}
    />
  );
}

export function CreateEvent() {
  return (
    <ResourceForm
      title="Create an event"
      endpoint="/communities/:communityId/events"
      fields={[
        { name: "communityId", label: "Community ID" },
        { name: "title", label: "Event title" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
        { name: "startsAt", label: "Starts at", type: "datetime-local" },
        { name: "endsAt", label: "Ends at", type: "datetime-local" },
        {
          name: "capacity",
          label: "Capacity",
          type: "number",
          required: false,
        },
        { name: "venue", label: "Venue", required: false },
      ]}
    />
  );
}

export function CreateBusiness() {
  return (
    <ResourceForm
      title="Submit a business listing"
      endpoint="/businesses"
      fields={[
        { name: "name", label: "Business name" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
        { name: "category", label: "Category" },
        { name: "location", label: "Location", required: false },
        {
          name: "contactEmail",
          label: "Contact email",
          type: "email",
          required: false,
        },
        { name: "phone", label: "Phone", required: false },
        { name: "website", label: "Website URL", required: false },
      ]}
    />
  );
}

export function CreateOpportunity() {
  return (
    <ResourceForm
      title="Publish an opportunity"
      endpoint="/opportunities"
      fields={[
        { name: "title", label: "Opportunity title" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
        { name: "category", label: "Category" },
        { name: "organization", label: "Organization", required: false },
        { name: "deadline", label: "Deadline", type: "date", required: false },
        {
          name: "applicationInstructions",
          label: "Application instructions",
          type: "textarea",
          required: false,
        },
      ]}
    />
  );
}

// Detail is the reusable page shell for a single resource entity. It loads the
// record by id, unwraps the response envelope, and then renders the correct
// action buttons depending on whether the resource is a community, event, or
// opportunity.
function Detail({ resource, endpoint }) {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [membership, setMembership] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const response = await api.get(`${endpoint}/${id}`);
        const payload = unwrapData(response);
        const nextItem =
          payload[resource] ||
          payload.item ||
          payload.community ||
          payload.event ||
          payload.business ||
          payload.opportunity ||
          null;

        setItem(nextItem);
        setMembership(payload.membership || null);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id, endpoint, resource]);

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorMessage>{error}</ErrorMessage>;
  }

  if (!item) {
    return <ErrorMessage>Unable to load this item.</ErrorMessage>;
  }

  return (
    <>
      <article className="detail-panel">
        <p className="eyebrow">COMMUNITYLINK / {resource.toUpperCase()}</p>
        <h1>{item.name || item.title}</h1>
        <p className="detail-description">{item.description || item.content}</p>
        <div className="detail-meta">
          {item.category || item.venue || item.organization || "CommunityLink"}
          {item.location ? ` · ${item.location}` : ""}
        </div>

        {resource === "community" && user && (
          <JoinButton id={id} onJoined={setMembership} />
        )}
        {resource === "event" && user && <RegisterButton id={id} />}
        {resource === "opportunity" &&
  user &&
  (String(item.createdBy?._id || item.createdBy) ===
  String(user._id || user.id) ? (
    <Link
      className="button button-primary"
      to={`/opportunities/${id}/applications`}
    >
      Manage Applications
    </Link>
  ) : (
    <ApplyButton id={id} />
  ))}
      </article>

      {resource === "community" && (
        <CommunityFeed id={id} membership={membership} />
      )}
    </>
  );
}

function CommunityFeed({ id, membership }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const canPublish = Boolean(user) && (membership?.status === "active" || user.globalRole === "admin");

  async function refresh() {
    try {
      const response = await api.get(`/communities/${id}/posts`);
      const payload = unwrapData(response);
      setPosts(Array.isArray(payload.items) ? payload.items : []);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [id]);

  async function publish(e) {
    e.preventDefault();

    try {
      await api.post(`/communities/${id}/posts`, { content });
      setContent("");
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="feed-section">
      <h2>Community feed</h2>

      {canPublish ? (
        <form onSubmit={publish} className="post-composer">
          <textarea
            rows="3"
            required
            aria-label="Write a community post"
            placeholder="Share something with this community…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <button className="button button-primary">Publish post</button>
        </form>
      ) : user ? (
        <p>Join this community before publishing a post.</p>
      ) : (
        <p>
          <Link to="/login">Sign in</Link> to join the conversation.
        </p>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {posts.map((post) => (
        <PostItem key={post._id} post={post} />
      ))}
    </section>
  );
}

function PostItem({ post }) {
  const { user } = useAuth();
  const [comments, setComments] = useState(post.comments || []);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [liked, setLiked] = useState(() => Boolean(user && post.likes?.some((userId) => String(userId) === String(user.id))));
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [likeBusy, setLikeBusy] = useState(false);

  async function comment(e) {
    e.preventDefault();

    try {
      const response = await api.post(`/posts/${post._id}/comments`, { content: draft });
      const payload = unwrapData(response);
      if (payload.comment) {
        setComments((current) => [...current, payload.comment]);
      }
      setDraft("");
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function toggleLike() {
    if (likeBusy) return;
    setLikeBusy(true);
    setMessage("");

    try {
      const response = liked
        ? await api.delete(`/posts/${post._id}/like`)
        : await api.post(`/posts/${post._id}/like`);
      const payload = unwrapData(response);
      setLiked(Boolean(payload.liked));
      setLikeCount(Number(payload.likeCount) || 0);
    } catch (requestError) {
      setMessage(requestError.message);
    } finally {
      setLikeBusy(false);
    }
  }

  async function report() {
    try {
      await api.post(`/posts/${post._id}/reports`, {
        reason: "Reported by community member",
      });
      setMessage("Report submitted.");
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <article className="feed-post">
      <p className="post-author">{post.author?.name || "Community member"}</p>
      <p>{post.content}</p>

      {user && (
        <button
          className="button button-quiet"
          type="button"
          aria-pressed={liked}
          disabled={likeBusy}
          onClick={toggleLike}
        >
          {likeBusy ? "Updating…" : liked ? "Unlike" : "Like"} ({likeCount})
        </button>
      )}

      {user && (
        <button className="button button-quiet" type="button" onClick={report}>
          Report post
        </button>
      )}

      {user && (
        <form onSubmit={comment} className="comment-form">
          <input
            required
            aria-label="Write a comment"
            placeholder="Write a comment…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="button button-dark">Comment</button>
        </form>
      )}

      {message && <p role="status" aria-live="polite">{message}</p>}

      {comments.map((commentItem) => (
        <p className="comment" key={commentItem._id}>
          <strong>{commentItem.author?.name || "Member"}:</strong>{" "}
          {commentItem.content}
        </p>
      ))}
    </article>
  );
}

function JoinButton({ id, onJoined }) {
  const [msg, setMsg] = useState("");

  return (
    <div>
      <button
        className="button button-primary"
        onClick={() =>
          api
            .post(`/communities/${id}/join`)
            .then((response) => {
              const payload = unwrapData(response);
              const status = payload.membership?.status || "active";
              onJoined?.(payload.membership || null);
              setMsg(
                status === "pending"
                  ? "Request sent for approval."
                  : "You joined this community."
              );
            })
            .catch((e) => setMsg(e.message))
        }
      >
        Join community
      </button>
      {msg && <p>{msg}</p>}
    </div>
  );
}

function RegisterButton({ id }) {
  const [msg, setMsg] = useState("");

  return (
    <div>
      <button
        className="button button-primary"
        onClick={() =>
          api
            .post(`/events/${id}/register`)
            .then(() => setMsg("You are registered."))
            .catch((e) => setMsg(e.message))
        }
      >
        Register for event
      </button>
      {msg && <p>{msg}</p>}
    </div>
  );
}

function ApplyButton({ id }) {
  const [msg, setMsg] = useState("");

  return (
    <div>
      <button
        className="button button-primary"
        onClick={() =>
          api
            .post(`/opportunities/${id}/applications`, {
              message: "I would like to apply.",
            })
            .then(() => setMsg("Application submitted."))
            .catch((e) => setMsg(e.message))
        }
      >
        Apply now
      </button>
      {msg && <p>{msg}</p>}
    </div>
  );
}

export function CommunityDetail() {
  return <Detail resource="community" endpoint="/communities" />;
}

export function EventDetail() {
  return <Detail resource="event" endpoint="/events" />;
}

export function BusinessDetail() {
  return <Detail resource="business" endpoint="/businesses" />;
}

export function OpportunityDetail() {
  return <Detail resource="opportunity" endpoint="/opportunities" />;
}

export function Applications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const response = await api.get("/applications/me");
        const payload = unwrapData(response);
        if (active) {
          setItems(
            Array.isArray(payload.applications) ? payload.applications : []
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

    loadApplications();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <h1>My applications</h1>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Loading />
      ) : items.length ? (
        items.map((application) => (
          <article className="list-row" key={application._id}>
            <strong>{application.opportunity?.title}</strong>
            <span>{application.status}</span>
          </article>
        ))
      ) : (
        <EmptyState
          title="No applications yet"
          text="Applications you submit will appear here."
        />
      )}
    </section>
  );
}

export function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const response = await api.get("/notifications");
        const payload = unwrapData(response);
        if (active) {
          setItems(
            Array.isArray(payload.notifications) ? payload.notifications : [],
          );
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || "Unable to load notifications.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadNotifications();
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = items.filter((notification) => !notification.isRead).length;

  async function markAsRead(id) {
    setError("");
    setBusyIds((current) => new Set(current).add(id));

    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((current) =>
        current.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification,
        ),
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to mark the notification as read.");
    } finally {
      setBusyIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  async function markAllAsRead() {
    setError("");
    setMarkingAll(true);

    try {
      await api.patch("/notifications/read-all");
      setItems((current) =>
        current.map((notification) => ({ ...notification, isRead: true })),
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>Notifications</h1>
          <p>You have {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}.</p>
        </div>
        <button
          className="button button-primary"
          type="button"
          onClick={markAllAsRead}
          disabled={loading || markingAll || unreadCount === 0}
        >
          {markingAll ? "Updating…" : "Mark all as read"}
        </button>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        error ? null : (
          <EmptyState
            title="You're all caught up"
            text="New community updates will appear here."
          />
        )
      ) : (
        items.map((notification) => (
          <article className="list-row" key={notification._id}>
            <div>
              <strong>{notification.message}</strong>
              <p>{formatDate(notification.createdAt)}</p>
            </div>
            <div>
              <span>{notification.isRead ? "Read" : "Unread"}</span>
              {!notification.isRead && (
                <button
                  className="button"
                  type="button"
                  onClick={() => markAsRead(notification._id)}
                  disabled={markingAll || busyIds.has(notification._id)}
                >
                  {busyIds.has(notification._id) ? "Updating…" : "Mark as read"}
                </button>
              )}
            </div>
          </article>
        ))
      )}
    </section>
  );
}

export function AdminDashboard() {
  return (
    <section>
      <h1>Admin dashboard</h1>
      <p>Review and manage community submissions.</p>
      <Link className="button button-primary" to="/admin/businesses">
        Review business submissions
      </Link>
    </section>
  );
}

export function NotFound() {
  return <section><h1>Page not found</h1><p>Sorry, this page does not exist.</p></section>;
}

export function OpportunityApplications() {
  const { id } = useParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    api
      .get(`/opportunities/${id}/applications`)
      .then((response) => {
        const payload = unwrapData(response);
        setApplications(
          Array.isArray(payload.applications) ? payload.applications : []
        );
      })
      .catch((err) => setError(err.message || "Failed to load applications."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusChange = async (applicationId, status) => {
    setUpdatingId(applicationId);
    setError("");

    try {
      const response = await api.patch(
        `/applications/${applicationId}/status`,
        { status }
      );

      const payload = unwrapData(response);

      setApplications((current) =>
        current.map((application) =>
          application._id === applicationId
            ? { ...application, ...payload.application }
            : application
        )
      );
    } catch (err) {
      setError(err.message || "Failed to update application status.");
    } finally {
      setUpdatingId("");
    }
  };

  if (loading) return <Loading label="Loading applications..." />;

  return (
    <section className="page-section">
      <h1>Opportunity Applications</h1>

      {error && <ErrorMessage message={error} />}

      {applications.length === 0 ? (
        <EmptyState message="No applications have been submitted yet." />
      ) : (
        <div className="resource-list">
          {applications.map((application) => (
            <article className="resource-card" key={application._id}>
              <h3>{application.applicant?.name || "Applicant"}</h3>

              <p>{application.applicant?.email}</p>
              <p>{application.message || "No application message provided."}</p>
              <p>
                Status: <strong>{application.status}</strong>
              </p>

              <div className="application-actions">
                {["reviewing", "accepted", "rejected"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={updatingId === application._id}
                    onClick={() =>
                      handleStatusChange(application._id, status)
                    }
                  >
                    {updatingId === application._id
                      ? "Updating..."
                      : `Mark ${status}`}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}