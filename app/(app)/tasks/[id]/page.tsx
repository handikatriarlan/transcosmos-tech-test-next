import type { Metadata } from "next";
import { TaskDetail } from "@/components/tasks/task-detail";

export const metadata: Metadata = {
  title: "Task",
};

export const instant = false;

export default async function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  return <TaskDetail taskId={id} />;
}
