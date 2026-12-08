import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, Search, X } from "lucide-react";
import { toast } from "sonner";

import { AsyncDataView } from "@/components/common/async-data-view";
import { CrudDataTable, type DataColumn } from "@/components/common/crud-data-table";
import { FormMultiSelect } from "@/components/common/form-multi-select";
import { FormSelect } from "@/components/common/form-select";
import { CinemaShell } from "@/components/layout/cinema-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEntityList, useEntityMutations } from "@/hooks/cinema-queries";
import type { BaseCrudService } from "@/services/base-crud.service";
import type { FilterParams } from "@/types/common.types";
import type { OptionSource, StaticOptions } from "@/types/form.types";

type FormValues = Record<string, string>;
type Entity = { id: string };

export interface EntityField<T extends Entity> {
  key: keyof T & string;
  label: string;
  /** `multiselect` keeps the chosen values as one comma-separated string. */
  kind?: "text" | "number" | "date" | "datetime" | "textarea" | "select" | "multiselect";
  required?: boolean;
  /** Inline choices of a `select` / `multiselect` field. */
  options?: StaticOptions;
  /**
   * API lookup feeding a `select` / `multiselect` field. A function receives the current form
   * values, for choices that depend on another field (undefined = nothing to choose yet).
   */
  source?: OptionSource | ((values: FormValues) => OptionSource | undefined);
  /** Clears this field when the named field changes (its choices depended on it). */
  dependsOn?: keyof T & string;
  /** Only shown and validated when creating a record. */
  createOnly?: boolean;
  placeholder?: string;
}

/** Turns a record value into the string the field's input expects. */
function toFormValue(kind: EntityField<Entity>["kind"], value: unknown): string {
  if (value === undefined || value === null) return "";
  if (kind === "date" || kind === "datetime") {
    const date = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString();
    return kind === "date" ? local.slice(0, 10) : local.slice(0, 16);
  }
  if (typeof value === "boolean" && kind === "select") return value ? "ACTIVE" : "INACTIVE";
  if (Array.isArray(value)) return value.map(String).join(",");
  return typeof value === "string" ? value : String(value);
}

export interface EntityPageConfig<T extends Entity, TCreate, TUpdate> {
  resource: string;
  title: string;
  eyebrow: string;
  description: string;
  iconLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  columns: DataColumn<T>[];
  fields: EntityField<T>[];
  service: BaseCrudService<T, TCreate, TUpdate>;
  parsePayload: (values: FormValues) => TCreate;
  /** Options of the status dropdown; the dropdown is shown only when this is set. */
  statusOptions?: { value: string; label: string }[];
  /**
   * Fetches what the edit form needs beyond the list row (e.g. a movie's formats). The form
   * opens with the row and is refilled when this resolves; saving waits for it.
   */
  loadEditRecord?: (record: T) => Promise<T>;
  /** Body of the "View details" dialog; the action is offered only when set. */
  DetailView?: ComponentType<{ record: T }>;
}

export function EntityManagementPage<T extends Entity, TCreate, TUpdate>({
  config,
}: {
  config: EntityPageConfig<T, TCreate, TUpdate>;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [viewing, setViewing] = useState<T | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const editRequest = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo<FilterParams>(
    () => ({
      offset: page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(status !== "all" ? { status } : {}),
      ...(sortBy ? { sortBy, sortOrder } : {}),
    }),
    [page, pageSize, search, sortBy, sortOrder, status],
  );
  const query = useEntityList(config.resource, config.service, queryParams);
  const mutations = useEntityMutations(config.resource, config.service);
  const visibleFields = useMemo(
    () => config.fields.filter((field) => !(editing && field.createOnly)),
    [config.fields, editing],
  );
  const schema = useMemo(
    () =>
      z.object(
        Object.fromEntries(
          visibleFields.map((field) => [
            field.key,
            field.required
              ? z.string().trim().min(1, `${field.label} is required`)
              : z.string().optional().or(z.literal("")),
          ]),
        ) as z.ZodRawShape,
      ),
    [visibleFields],
  );
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: {} });

  const openCreate = () => {
    editRequest.current += 1;
    setEditLoading(false);
    setEditing(null);
    form.reset(Object.fromEntries(config.fields.map((field) => [field.key, ""])));
    setDialogOpen(true);
  };

  const fillForm = (record: T) =>
    form.reset(
      Object.fromEntries(
        config.fields.map((field) => [field.key, toFormValue(field.kind, record[field.key])]),
      ),
    );

  const openEdit = (record: T) => {
    setEditing(record);
    fillForm(record);
    setDialogOpen(true);
    const load = config.loadEditRecord;
    if (!load) return;
    const request = ++editRequest.current;
    setEditLoading(true);
    load(record)
      .then((full) => {
        if (request === editRequest.current) fillForm(full);
      })
      .catch((error: unknown) => {
        if (request === editRequest.current)
          toast.error(error instanceof Error ? error.message : "Could not load the record");
      })
      .finally(() => {
        if (request === editRequest.current) setEditLoading(false);
      });
  };

  const save = form.handleSubmit((values) => {
    if (editLoading) return;
    const payload = config.parsePayload(values);
    if (editing) {
      mutations.update.mutate(
        { id: editing.id, payload: payload as TUpdate },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      mutations.create.mutate(payload, { onSuccess: () => setDialogOpen(false) });
    }
  });

  const columns = config.columns;
  const totalPages = Math.max(query.data?.totalPages ?? 0, 1);

  return (
    <CinemaShell title={config.title} eyebrow={config.eyebrow}>
      <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm text-muted-foreground">{config.description}</p>
          <p className="mt-2 text-xs text-muted-foreground">{config.iconLabel}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" /> Add {config.title.slice(0, -1)}
        </Button>
      </div>

      <div className="mb-4 flex flex-col gap-3 border-y border-border py-4 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9 pr-9"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={`Search ${config.title.toLowerCase()}…`}
            aria-label={`Search ${config.title.toLowerCase()}`}
          />
          {searchInput && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
        {config.statusOptions && (
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {config.statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <p className="ml-auto text-xs tabular-nums text-muted-foreground">
          {query.data ? `${query.data.totalItems} records` : ""}
        </p>
      </div>

      <AsyncDataView
        data={query.data?.results}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle={config.emptyTitle}
        emptyDescription={config.emptyDescription}
      >
        {(data) => (
          <div className="border-b border-border">
            <CrudDataTable
              data={data}
              columns={columns}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={(key) => {
                setSortOrder(sortBy === key && sortOrder === "asc" ? "desc" : "asc");
                setSortBy(key);
                setPage(1);
              }}
              onEdit={openEdit}
              onDelete={setDeleting}
              onView={config.DetailView ? setViewing : undefined}
            />
          </div>
        )}
      </AsyncDataView>

      {query.data && query.data.totalItems > 0 && (
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setPageSize(Number(value));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-28" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 rows</SelectItem>
                <SelectItem value="20">20 rows</SelectItem>
                <SelectItem value="50">50 rows</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) form.reset();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Edit ${config.title.slice(0, -1).toLowerCase()}`
                : `Add ${config.title.slice(0, -1).toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>Enter the record details below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            {visibleFields.map((field) => {
              const error = form.formState.errors[field.key];
              const source =
                typeof field.source === "function" ? field.source(form.watch()) : field.source;
              const setFieldValue = (value: string) => {
                form.setValue(field.key as string, value, { shouldValidate: true });
                for (const dependent of config.fields) {
                  if (dependent.dependsOn === field.key) form.setValue(dependent.key as string, "");
                }
              };
              return (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={`${config.resource}-${field.key}`}>
                    {field.label}
                    {field.required && <span className="ml-1 text-primary">*</span>}
                  </Label>
                  {field.kind === "textarea" ? (
                    <Textarea
                      id={`${config.resource}-${field.key}`}
                      rows={3}
                      placeholder={field.placeholder}
                      {...form.register(field.key)}
                    />
                  ) : field.kind === "select" ? (
                    <FormSelect
                      id={`${config.resource}-${field.key}`}
                      value={form.watch(field.key) ?? ""}
                      onChange={setFieldValue}
                      options={field.options}
                      source={source}
                      clearable={!field.required}
                      placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`}
                    />
                  ) : field.kind === "multiselect" ? (
                    <FormMultiSelect
                      id={`${config.resource}-${field.key}`}
                      value={form.watch(field.key) ?? ""}
                      onChange={setFieldValue}
                      options={field.options}
                      source={source}
                      {...(field.placeholder ? { emptyText: field.placeholder } : {})}
                    />
                  ) : (
                    <Input
                      id={`${config.resource}-${field.key}`}
                      type={field.kind === "datetime" ? "datetime-local" : (field.kind ?? "text")}
                      step={field.kind === "number" ? "any" : undefined}
                      placeholder={field.placeholder}
                      {...form.register(field.key)}
                    />
                  )}
                  {error && <p className="text-xs text-destructive">{String(error.message)}</p>}
                </div>
              );
            })}
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={editLoading || mutations.create.isPending || mutations.update.isPending}
              >
                {editLoading
                  ? "Loading…"
                  : mutations.create.isPending || mutations.update.isPending
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Create record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {config.DetailView && (
        <Dialog
          open={Boolean(viewing)}
          onOpenChange={(open) => {
            if (!open) setViewing(null);
          }}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                {viewing ? String(viewing[columns[0]?.key ?? "id"] ?? "Details") : "Details"}
              </DialogTitle>
              <DialogDescription>Full record details</DialogDescription>
            </DialogHeader>
            {viewing && <config.DetailView record={viewing} />}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const record = viewing;
                  setViewing(null);
                  if (record) openEdit(record);
                }}
              >
                Edit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The record will be removed from the cinema service.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutations.remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting)
                  mutations.remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CinemaShell>
  );
}
