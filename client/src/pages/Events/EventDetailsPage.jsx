import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  cancelEvent,
  cancelRegistration,
  getEvent,
  getEventRegistrations,
  registerForEvent,
} from "../../services/eventService";
import { ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [eventItem, setEventItem] = useState(null);
  const [myRegistration, setMyRegistration] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadEventAndAttendees() {
    setLoading(true);
    setError("");

    try {
      const response = await getEvent(id);
      const payload = unwrapData(response);
      const nextEvent = payload.event || payload.item || payload || null;
      setEventItem(nextEvent?._id || nextEvent?.title ? nextEvent : null);
      setMyRegistration(payload.registration || null);

      const eventCreatorId =
        nextEvent?.createdBy?._id ||
        nextEvent?.createdBy?.id ||
        nextEvent?.createdBy;
      const canViewRegistrations =
        user &&
        ((eventCreatorId &&
          String(eventCreatorId) === String(user._id || user.id)) ||
          user.globalRole === "admin");

      if (canViewRegistrations && nextEvent?._id) {
        try {
          const regResponse = await getEventRegistrations(id);
          const regPayload = unwrapData(regResponse);
          const list = Array.isArray(regPayload)
            ? regPayload
            : regPayload.registrations || regPayload.items || [];
          setRegistrations(list);
        } catch (registrationError) {
          setRegistrations([]);
          setError(registrationError.message);
        }
      } else {
        setRegistrations([]);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEventAndAttendees();
  }, [id, user?._id, user?.id]);

  const currentUserId = user?._id || user?.id;
  const creatorId =
    eventItem?.createdBy?._id || eventItem?.createdBy?.id || eventItem?.createdBy;
  const isOwner = Boolean(
    currentUserId &&
      ((creatorId && String(creatorId) === String(currentUserId)) ||
      user?.globalRole === "admin")
  );
  const isCancelled = eventItem?.status === "cancelled";
  const registrationOpen =
    eventItem?.status === "upcoming" &&
    new Date(eventItem.startsAt).getTime() > Date.now();
  const canRegister =
    registrationOpen &&
    (!myRegistration ||
      myRegistration.status === "cancelled");
  const canCancelRegistration =
    registrationOpen && myRegistration?.status === "registered";

  async function handleRegister() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await registerForEvent(id);
      setNotice("You are registered for this event.");
      await loadEventAndAttendees();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRegistration() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await cancelRegistration(id);
      setNotice("Your registration has been cancelled.");
      await loadEventAndAttendees();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelEvent() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await cancelEvent(id);
      setNotice("Event has been cancelled.");
      await loadEventAndAttendees();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <Loading />;
  }

  if (error && !eventItem) {
    return <ErrorMessage>{error}</ErrorMessage>;
  }

  if (!eventItem) {
    return <ErrorMessage>Unable to load this event.</ErrorMessage>;
  }

  return (
    <>
      <article className="detail-panel">
        <p className="eyebrow">
          COMMUNITYLINK / EVENT
          {eventItem.status ? ` · ${eventItem.status.toUpperCase()}` : ""}
        </p>
        <h1>{eventItem.title || eventItem.name}</h1>
        <p className="detail-description">{eventItem.description}</p>

        <div className="detail-meta">
          {eventItem.venue || eventItem.location || "CommunityLink"}
          {eventItem.startsAt ? ` · Starts: ${formatDate(eventItem.startsAt)}` : ""}
          {eventItem.endsAt ? ` · Ends: ${formatDate(eventItem.endsAt)}` : ""}
          {eventItem.capacity ? ` · Capacity: ${eventItem.capacity}` : ""}
        </div>

        <ErrorMessage>{error}</ErrorMessage>
        {notice && <p>{notice}</p>}

        {user ? (
          <div className="detail-actions">
            {canRegister && (
              <button
                type="button"
                className="button button-primary"
                disabled={busy}
                onClick={handleRegister}
              >
                {busy ? "Working…" : "Register for event"}
              </button>
            )}
            {canCancelRegistration && (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={handleCancelRegistration}
              >
                Cancel registration
              </button>
            )}
            {myRegistration?.status === "registered" && (
              <p role="status">You are registered for this event.</p>
            )}
            {isOwner && !isCancelled && (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={handleCancelEvent}
              >
                Cancel event
              </button>
            )}
          </div>
        ) : (
          <p>
            <Link to="/login">Sign in</Link> to register for this event.
          </p>
        )}
      </article>

      {isOwner && (
        <section className="feed-section">
          <h2>Registrations ({registrations.length})</h2>
          {registrations.length ? (
            registrations.map((reg) => {
              const attendee = reg.user || {};
              const label =
                attendee.name || attendee.email || attendee._id || reg._id;
              return (
                <article className="list-row" key={reg._id || label}>
                  <strong>{label}</strong>
                  <span>{reg.status || "registered"}</span>
                </article>
              );
            })
          ) : (
            <p>No registrations recorded yet.</p>
          )}
        </section>
      )}
    </>
  );
}
