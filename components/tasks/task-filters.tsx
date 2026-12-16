"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_SORT_OPTIONS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskFilters as TaskFiltersValue,
} from "@/lib/tasks";
import type { User } from "@/lib/types";

interface TaskFiltersProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  filters: TaskFiltersValue;
  users: User[];
  showClear: boolean;
  onFilterChange: (patch: Partial<Pick<TaskFiltersValue, "status" | "priority" | "assigneeId" | "sort">>) => void;
  onClear: () => void;
}

export function TaskFilters({
  searchInput,
  onSearchChange,
  filters,
  users,
  showClear,
  onFilterChange,
  onClear,
}: TaskFiltersProps) {
  return (
    <section aria-label="Task filters" className="rounded-card border border-line bg-surface p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-12">
        <div className="relative sm:col-span-2 xl:col-span-4">
          <label htmlFor="task-search" className="sr-only">
            Search tasks
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="task-search"
            type="search"
            placeholder="Search by title or description"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            className="pl-10"
          />
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="task-filter-status" className="sr-only">
            Filter by status
          </label>
          <Select
            id="task-filter-status"
            value={filters.status}
            onChange={(event) =>
              onFilterChange({ status: event.target.value as TaskFiltersValue["status"] })
            }
          >
            <option value="">All statuses</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="task-filter-priority" className="sr-only">
            Filter by priority
          </label>
          <Select
            id="task-filter-priority"
            value={filters.priority}
            onChange={(event) =>
              onFilterChange({ priority: event.target.value as TaskFiltersValue["priority"] })
            }
          >
            <option value="">All priorities</option>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </Select>
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="task-filter-assignee" className="sr-only">
            Filter by assignee
          </label>
          <Select
            id="task-filter-assignee"
            value={filters.assigneeId}
            onChange={(event) => onFilterChange({ assigneeId: event.target.value })}
          >
            <option value="">All assignees</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="task-filter-sort" className="sr-only">
            Sort tasks
          </label>
          <Select
            id="task-filter-sort"
            value={filters.sort}
            onChange={(event) => onFilterChange({ sort: event.target.value })}
          >
            {TASK_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {showClear && (
        <div className="mt-3 flex justify-end border-t border-line pt-3">
          <Button variant="ghost" size="sm" onClick={onClear} className="text-ink-soft">
            <X aria-hidden="true" className="size-4" />
            Clear filters
          </Button>
        </div>
      )}
    </section>
  );
}
