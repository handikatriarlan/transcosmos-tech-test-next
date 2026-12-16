import type { ReactNode } from "react";
import { Activity, ListTodo, MessageSquare } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";

const capabilities = [
  {
    icon: ListTodo,
    title: "Tasks from first note to done",
    description: "Create, assign, filter, and search the tasks that belong to you.",
  },
  {
    icon: MessageSquare,
    title: "Comments beside the work",
    description: "Keep decisions and follow-ups attached to the task they explain.",
  },
  {
    icon: Activity,
    title: "An event trail you can inspect",
    description: "Admins can review captured product events in a dedicated dashboard.",
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <aside className="hidden flex-col justify-between bg-ink-panel px-10 py-12 text-on-ink lg:flex xl:px-14">
        <Wordmark tone="light" withDescriptor />

        <div className="max-w-[30rem] space-y-9 py-10">
          <div className="space-y-4">
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-on-ink xl:text-5xl">
              Work, set in order.
            </h1>
            <p className="max-w-[26rem] text-base leading-relaxed text-on-ink-muted">
              A calm place to plan tasks, follow progress, and keep every conversation attached to the
              work it belongs to.
            </p>
          </div>

          <ul className="space-y-5 border-t border-on-ink/15 pt-7">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-control border border-on-ink/15 text-on-ink-muted">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-on-ink">{title}</p>
                  <p className="max-w-[23rem] text-sm leading-relaxed text-on-ink-muted">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-on-ink-muted">Focused task tracking for small product teams.</p>
      </aside>

      <main className="flex min-h-dvh flex-col bg-canvas">
        <header className="flex h-16 items-center px-5 lg:hidden">
          <Wordmark withDescriptor />
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-10 pt-4 sm:px-8 lg:py-12">
          <div className="w-full max-w-[26rem]">{children}</div>
        </div>
      </main>
    </div>
  );
}
