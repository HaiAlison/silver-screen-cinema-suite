import { ArrowDown, ArrowUp, ArrowUpDown, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DataColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  format?: (value: T[keyof T], record: T) => string;
}

interface CrudDataTableProps<T extends { id: string }> {
  data: T[];
  columns: DataColumn<T>[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort: (key: string) => void;
  onEdit: (record: T) => void;
  onDelete: (record: T) => void;
  /** Adds a "View details" action when given. */
  onView?: ((record: T) => void) | undefined;
}

export function CrudDataTable<T extends { id: string }>({
  data,
  columns,
  sortBy,
  sortOrder,
  onSort,
  onEdit,
  onDelete,
  onView,
}: CrudDataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={String(column.key)}
                className="h-11 whitespace-nowrap text-xs font-semibold uppercase text-muted-foreground"
              >
                {column.sortable ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-3 h-8 px-3 text-xs font-semibold uppercase text-muted-foreground"
                    onClick={() => onSort(String(column.key))}
                  >
                    {column.label}
                    {sortBy === String(column.key) ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="ml-2 size-3.5" />
                      ) : (
                        <ArrowDown className="ml-2 size-3.5" />
                      )
                    ) : (
                      <ArrowUpDown className="ml-2 size-3.5" />
                    )}
                  </Button>
                ) : (
                  column.label
                )}
              </TableHead>
            ))}
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((record) => (
            <TableRow key={record.id} className="border-border">
              {columns.map((column) => {
                const value = record[column.key];
                const formatted = column.format ? column.format(value, record) : formatValue(value);
                return (
                  <TableCell key={String(column.key)} className="max-w-64 truncate py-4 text-sm">
                    {formatted}
                  </TableCell>
                );
              })}
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Actions for ${String(record[columns[0]?.key] ?? record.id)}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {onView && (
                      <DropdownMenuItem onSelect={() => onView(record)}>
                        View details
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => onEdit(record)}>Edit</DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => onDelete(record)}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object")
    return Array.isArray(value)
      ? value
          .map((item) =>
            typeof item === "object" && item !== null && "name" in item
              ? String(item.name)
              : String(item),
          )
          .join(", ")
      : "—";
  return String(value);
}
