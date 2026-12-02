import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import api from "../services/api";
import ResourceList from "../components/common/ResourceList";
import ResourceForm from "../components/forms/ResourceForm";
import ReportContent from "../components/common/ReportContent";
import { ErrorMessage, Loading } from "../components/common/Feedback";
import AdminActivityChart from "./Admin/AdminActivityChart";
import "./AdminDashboard.css";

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
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [membership, setMembership] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [busyAction, setBusyAction] = useState(false);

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

  const isAdmin = user?.globalRole === "admin";
  const isCommunityManager =
    isAdmin || ["owner", "moderator"].includes(membership?.role);
  const canArchiveCommunity =
    resource === "community" &&
    (isAdmin || membership?.role === "owner") &&
    item.status === "active";
  const eventCreatorId =
    typeof item.createdBy === "object" ? item.createdBy?._id : item.createdBy;
  const canCancelEvent =
    resource === "event" &&
    item.status === "upcoming" &&
    (isAdmin ||
      eventCreatorId === user?.id ||
      eventCreatorId === user?._id ||
      isCommunityManager);

  async function archiveCommunity() {
    if (
      !window.confirm(
        "Archive this community? It will no longer be visible to members. A platform administrator can restore it later.",
      )
    ) {
      return;
    }

    setBusyAction(true);
    setActionError("");
    try {
      await api.delete(`/communities/${id}`);
      navigate("/communities");
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyAction(false);
    }
  }

  async function cancelEvent() {
    if (
      !window.confirm(
        "Cancel this event? It will be removed from upcoming events.",
      )
    ) {
      return;
    }

    setBusyAction(true);
    setActionError("");
    try {
      await api.delete(`/events/${id}`);
      navigate("/events");
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyAction(false);
    }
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

        {resource === "community" && user && <JoinButton id={id} />}
        {resource === "event" && user && <RegisterButton id={id} />}
        {resource === "opportunity" && user && <ApplyButton id={id} />}
        {resource === "community" && user && (
          <ReportContent
            targetType="community"
            targetId={id}
            targetLabel="community"
          />
        )}
        {canArchiveCommunity && (
          <div className="detail-action">
            <button
              className="button button-quiet"
              type="button"
              disabled={busyAction}
              onClick={archiveCommunity}
            >
              {busyAction ? "Archiving…" : "Archive community"}
            </button>
          </div>
        )}
        {canCancelEvent && (
          <div className="detail-action">
            <button
              className="button button-quiet"
              type="button"
              disabled={busyAction}
              onClick={cancelEvent}
            >
              {busyAction ? "Cancelling…" : "Cancel event"}
            </button>
          </div>
        )}
        <ErrorMessage>{actionError}</ErrorMessage>
      </article>

      {resource === "community" && (
        <>
          <CommunityChannels id={id} canManage={isCommunityManager} />
          <CommunityFeed
            id={id}
            canModerate={isCommunityManager}
            canPublish={isAdmin || membership?.status === "active"}
          />
        </>
      )}
    </>
  );
}

function CommunityChannels({ id, canManage }) {
  const { user } = useAuth();
  const [channels, setChannels] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const response = await api.get(`/communities/${id}/channels`);
      const payload = unwrapData(response);
      setChannels(Array.isArray(payload.items) ? payload.items : []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [id]);

  async function createChannel(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await api.post(`/communities/${id}/channels`, { name, description });
      setName("");
      setDescription("");
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function archiveChannel(channel) {
    if (!window.confirm(`Archive the “${channel.name}” channel?`)) {
      return;
    }

    setError("");
    try {
      await api.delete(`/channels/${channel._id}`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section className="feed-section channel-section">
      <div className="channel-section-heading">
        <div>
          <h2>Channels</h2>
          <p>Topic-based discussions for this community.</p>
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {canManage && user && (
        <form className="post-composer channel-composer" onSubmit={createChannel}>
          <label className="field">
            Channel name
            <input
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Community announcements"
            />
          </label>
          <label className="field">
            What is this channel for?
            <textarea
              required
              maxLength={500}
              rows="3"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the topic and what members should post here."
            />
          </label>
          <button className="button button-primary" disabled={busy}>
            {busy ? "Creating…" : "Create channel"}
          </button>
        </form>
      )}

      {channels.length ? (
        <div className="channel-list">
          {channels.map((channel) => (
            <article className="resource-browser-row" key={channel._id}>
              <Link to={`/channels/${channel._id}`}>
                <strong>{channel.name}</strong>
                <span className="resource-browser-row-summary">
                  {channel.description}
                </span>
                <span className="resource-browser-row-foot">
                  Open channel
                </span>
              </Link>
              {canManage && (
                <button
                  className="button button-quiet"
                  type="button"
                  onClick={() => archiveChannel(channel)}
                >
                  Archive channel
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p>No channels yet.</p>
      )}
    </section>
  );
}

function CommunityFeed({
  id,
  canModerate,
  canPublish = false,
  channelId = "",
}) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const postsEndpoint = channelId
    ? `/channels/${channelId}/posts`
    : `/communities/${id}/posts`;

  async function refresh() {
    try {
      const response = await api.get(postsEndpoint);
      const payload = unwrapData(response);
      setPosts(Array.isArray(payload.items) ? payload.items : []);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [id, channelId]);

  async function publish(e) {
    e.preventDefault();

    try {
      await api.post(postsEndpoint, { content });
      setContent("");
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="feed-section">
      <h2>{channelId ? "Channel discussion" : "Community feed"}</h2>

      {user && canPublish ? (
        <form onSubmit={publish} className="post-composer">
          <textarea
            rows="3"
            required
            placeholder="Share something with this community…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <button className="button button-primary">Publish post</button>
        </form>
      ) : !user ? (
        <p>
          <Link to="/login">Sign in</Link> to publish posts and comments.
        </p>
      ) : (
        <p>Join this community to publish posts and comments.</p>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {posts.map((post) => (
        <PostItem
          key={post._id}
          post={post}
          canModerate={canModerate}
          canComment={channelId ? canPublish : Boolean(user)}
          onRemoved={refresh}
        />
      ))}
    </section>
  );
}

function PostItem({ post, canModerate, canComment, onRemoved }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get(`/posts/${post._id}/comments`)
      .then((response) => {
        const payload = unwrapData(response);
        setComments(Array.isArray(payload.comments) ? payload.comments : []);
      })
      .catch(() => {});
  }, [post._id]);

  async function comment(e) {
    e.preventDefault();

    try {
      await api.post(`/posts/${post._id}/comments`, { content: draft });
      setDraft("");

      const response = await api.get(`/posts/${post._id}/comments`);
      const payload = unwrapData(response);
      setComments(Array.isArray(payload.comments) ? payload.comments : []);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function removePost() {
    if (!window.confirm("Remove this post from the community?")) {
      return;
    }

    try {
      await api.delete(`/posts/${post._id}`);
      await onRemoved();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function removeComment(commentId) {
    if (!window.confirm("Remove this comment from the community?")) {
      return;
    }

    try {
      await api.delete(`/comments/${commentId}`);
      const response = await api.get(`/posts/${post._id}/comments`);
      const payload = unwrapData(response);
      setComments(Array.isArray(payload.comments) ? payload.comments : []);
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  return (
    <article className="feed-post">
      <p className="post-author">{post.author?.name || "Community member"}</p>
      <p>{post.content}</p>
      {canModerate && (
        <button
          className="button button-quiet"
          type="button"
          onClick={removePost}
        >
          Remove post
        </button>
      )}

      {user && (
        <ReportContent
          targetType="post"
          targetId={post._id}
          targetLabel="post"
        />
      )}

      {user && canComment && (
        <form onSubmit={comment} className="comment-form">
          <input
            required
            placeholder="Write a comment…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="button button-dark">Comment</button>
        </form>
      )}
      {user && !canComment && (
        <p>Join this community to comment in this channel.</p>
      )}

      {message && <p>{message}</p>}

      {comments.map((commentItem) => (
        <div className="comment" key={commentItem._id}>
          <p>
            <strong>{commentItem.author?.name || "Member"}:</strong>{" "}
            {commentItem.content}
          </p>
          {user && (
            <ReportContent
              targetType="comment"
              targetId={commentItem._id}
              targetLabel="comment"
            />
          )}
          {canModerate && (
            <button
              className="button button-quiet"
              type="button"
              onClick={() => removeComment(commentItem._id)}
            >
              Remove comment
            </button>
          )}
        </div>
      ))}
    </article>
  );
}

function JoinButton({ id }) {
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
  const { id } = useParams();
  return (
    <ResourceList
      title="Communities"
      endpoint="/communities"
      type="communities"
      description="Find a group where you can belong, contribute and grow."
      createPath="/communities/create"
      selectedId={id}
      detail={<Detail resource="community" endpoint="/communities" />}
    />
  );
}

export function ChannelDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [membership, setMembership] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadChannel() {
      try {
        const response = await api.get(`/channels/${id}`);
        const payload = unwrapData(response);
        if (active) {
          setChannel(payload.channel || null);
          setMembership(payload.membership || null);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      }
    }

    loadChannel();
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return <ErrorMessage>{error}</ErrorMessage>;
  }
  if (!channel) {
    return <Loading />;
  }

  const community = channel.community;
  const canManage =
    user?.globalRole === "admin" ||
    ["owner", "moderator"].includes(membership?.role);

  async function archiveChannel() {
    if (!window.confirm(`Archive the “${channel.name}” channel?`)) {
      return;
    }

    try {
      await api.delete(`/channels/${id}`);
      navigate(`/communities/${community._id}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <article className="detail-panel">
        <Link to={`/communities/${community._id}`}>
          ← Back to {community.name}
        </Link>
        <p className="eyebrow">COMMUNITYLINK / CHANNEL</p>
        <h1>{channel.name}</h1>
        <p className="detail-description">{channel.description}</p>
        {user && (
          <ReportContent
            targetType="channel"
            targetId={channel._id}
            targetLabel="channel"
          />
        )}
        {canManage && (
          <button
            className="button button-quiet"
            type="button"
            onClick={archiveChannel}
          >
            Archive channel
          </button>
        )}
      </article>
      <CommunityFeed
        id={community._id}
        channelId={channel._id}
        canModerate={canManage}
        canPublish={
          user?.globalRole === "admin" || membership?.status === "active"
        }
      />
    </>
  );
}

export function EventDetail() {
  const { id } = useParams();
  return (
    <ResourceList
      title="Events"
      endpoint="/events"
      type="events"
      description="Discover activities and experiences happening across your communities."
      createPath="/events/create"
      selectedId={id}
      detail={<Detail resource="event" endpoint="/events" />}
    />
  );
}

export function BusinessDetail() {
  const { id } = useParams();
  return (
    <ResourceList
      title="Businesses"
      endpoint="/businesses"
      type="businesses"
      description="Explore businesses and services shared by the community."
      createPath="/businesses/create"
      selectedId={id}
      detail={<Detail resource="business" endpoint="/businesses" />}
    />
  );
}

export function OpportunityDetail() {
  const { id } = useParams();
  return (
    <ResourceList
      title="Opportunities"
      endpoint="/opportunities"
      type="opportunities"
      description="Find opportunities to learn, contribute and move forward."
      createPath="/opportunities/create"
      selectedId={id}
      detail={<Detail resource="opportunity" endpoint="/opportunities" />}
    />
  );
}

export function Applications() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get("/applications/me")
      .then((response) => {
        const payload = unwrapData(response);
        setItems(Array.isArray(payload.applications) ? payload.applications : []);
      })
      .catch(() => {});
  }, []);

  return (
    <section>
      <h1>My applications</h1>
      {items.map((application) => (
        <article className="list-row" key={application._id}>
          <strong>{application.opportunity?.title}</strong>
          <span>{application.status}</span>
        </article>
      ))}
    </section>
  );
}

export function Notifications() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get("/notifications")
      .then((response) => {
        const payload = unwrapData(response);
        setItems(Array.isArray(payload.notifications) ? payload.notifications : []);
      })
      .catch(() => {});
  }, []);

  return (
    <section>
      <h1>Notifications</h1>
      {items.map((notification) => (
        <article className="list-row" key={notification._id}>
          <span>{notification.message}</span>
        </article>
      ))}
    </section>
  );
}

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let isCurrentRequest = true;

    async function loadStats() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/dashboard");

        if (isCurrentRequest) {
          setStats(unwrapData(response));
          setLastUpdated(new Date());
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

    loadStats();

    // Ignore this request if the administrator leaves before it finishes.
    return () => {
      isCurrentRequest = false;
    };
  }, [refreshKey]);

  const dashboardStats = [
    {
      key: "users",
      label: "Registered users",
      detail: "Registered accounts",
      icon: "US",
    },
    {
      key: "communities",
      label: "Communities",
      detail: "Currently active",
      icon: "CO",
    },
    {
      key: "posts",
      label: "Published posts",
      detail: "Visible to members",
      icon: "PO",
    },
    {
      key: "openReports",
      label: "Open reports",
      detail: "Waiting for review",
      icon: "RP",
      attention: true,
    },
    {
      key: "pendingBusinesses",
      label: "Pending businesses",
      detail: "Awaiting review",
      icon: "BU",
    },
  ];

  return (
    <section
      className="admin-dashboard"
      aria-labelledby="admin-dashboard-title"
    >
      <header className="admin-dashboard-header">
        <div>
          <p className="admin-dashboard-kicker">COMMUNITYLINK | ADMINISTRATION</p>
          <h1 id="admin-dashboard-title">Platform overview</h1>
          <p>Here is a clear snapshot of what is happening across your community.</p>
        </div>
        <div className="admin-dashboard-header-actions">
          {lastUpdated && (
            <span className="admin-dashboard-updated">
              Updated{" "}
              {lastUpdated.toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
          )}
          <button
            className="button button-quiet admin-dashboard-refresh"
            type="button"
            disabled={loading}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            {loading ? "Updating..." : "Refresh"}
          </button>
        </div>
      </header>

      <ErrorMessage>{error}</ErrorMessage>

      {!stats && loading ? (
        <Loading />
      ) : stats ? (
        <>
          <div
            className="admin-stat-grid"
            aria-label="Platform statistics"
            aria-live="polite"
          >
            {dashboardStats.map(({ key, label, detail, icon, attention }) => (
              <article
                className={`admin-stat-card${attention ? " admin-stat-card-attention" : ""}`}
                key={key}
              >
                <div className="admin-stat-card-top">
                  <span className="admin-stat-icon" aria-hidden="true">
                    {icon}
                  </span>
                  {attention && Number(stats[key]) > 0 && (
                    <span className="admin-stat-status">Needs attention</span>
                  )}
                </div>
                <p className="admin-stat-label">{label}</p>
                <p className="admin-stat-value">
                  {typeof stats[key] === "number"
                    ? new Intl.NumberFormat().format(stats[key])
                    : stats[key] ?? "—"}
                </p>
                <p className="admin-stat-detail">{detail}</p>
              </article>
            ))}
          </div>

          <AdminActivityChart activity={stats.activity} />

          <section
            className="admin-dashboard-actions"
            aria-labelledby="admin-actions-title"
          >
            <div className="admin-dashboard-section-heading">
              <div>
                <p className="admin-dashboard-kicker">QUICK ACTIONS</p>
                <h2 id="admin-actions-title">Keep things moving</h2>
              </div>
              <p>Go straight to the tasks that need your attention.</p>
            </div>
            <div className="admin-action-grid">
              <Link className="admin-action-card" to="/admin/reports">
                <span className="admin-action-icon" aria-hidden="true">
                  R
                </span>
                <span className="admin-action-copy">
                  <strong>Review reports</strong>
                  <span>
                    {stats.openReports === 1
                      ? "1 report is waiting for review"
                      : `${stats.openReports ?? 0} reports are waiting for review`}
                  </span>
                </span>
                <span className="admin-action-arrow" aria-hidden="true">
                  &gt;
                </span>
              </Link>
              <Link className="admin-action-card" to="/admin/communities">
                <span className="admin-action-icon" aria-hidden="true">
                  C
                </span>
                <span className="admin-action-copy">
                  <strong>Community safety</strong>
                  <span>
                    Review community status and restore access after review
                  </span>
                </span>
                <span className="admin-action-arrow" aria-hidden="true">
                  &gt;
                </span>
              </Link>
            </div>
          </section>
        </>
      ) : (
        <div className="admin-dashboard-error">
          <p>We could not load the platform overview.</p>
          <button
            className="button button-primary"
            type="button"
            disabled={loading}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      )}
    </section>
  );
}

export function NotFound() {
  return <section><h1>Page not found</h1><p>Sorry, this page does not exist.</p></section>;
}
