import ResourceList from "../../components/common/ResourceList";

export default function EventListPage() {
  return (
    <ResourceList
      title="Events"
      endpoint="/events"
      type="events"
      description="Discover upcoming community meetups, workshops, and gatherings."
      createPath="/events/create"
    />
  );
}
