import type { Metadata } from "next";
import { EventsDashboard } from "@/components/events/events-dashboard";

export const metadata: Metadata = {
  title: "Event tracking",
};

export const instant = false;

export default function EventsPage() {
  return <EventsDashboard />;
}
