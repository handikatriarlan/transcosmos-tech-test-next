import type { Metadata } from "next";
import { TasksWorkspace } from "@/components/tasks/tasks-workspace";

export const metadata: Metadata = {
  title: "Tasks",
};

export const instant = false;

export default function TasksPage() {
  return <TasksWorkspace />;
}
