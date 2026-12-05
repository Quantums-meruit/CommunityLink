import api from "./api";

export const listEvents = (params) => api.get("/events", { params });

export const listCommunityEvents = (communityId, params) =>
  api.get(`/communities/${communityId}/events`, { params });

export const createEvent = (communityId, payload) =>
  api.post(`/communities/${communityId}/events`, payload);

export const getEvent = (id) => api.get(`/events/${id}`);

export const updateEvent = (id, payload) => api.patch(`/events/${id}`, payload);

export const cancelEvent = (id) => api.delete(`/events/${id}`);

export const registerForEvent = (id) => api.post(`/events/${id}/register`);

export const cancelRegistration = (id) => api.delete(`/events/${id}/register`);

export const getEventRegistrations = (id) =>
  api.get(`/events/${id}/registrations`);
