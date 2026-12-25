"use client";

import type { ReactNode } from "react";

import { ProfileTablePaginationFooter } from "@/components/profile/shared/profile-table-pagination-footer";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { profileTableClass, profileTableSectionClass, profileTableWrapClass } from "@/lib/profile/table-filters";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

type PaginationFooterProps = Omit<
  React.ComponentProps<typeof ProfileTablePaginationFooter>,
  "colSpan" | "pageJumpId"
>;

type Props = {
  title?: string;
  filters?: ReactNode;
  showFilters?: boolean;
  isLoading: boolean;
  totalCount: number;
  hasRows: boolean;
  hasFilters: boolean;
  emptyMessage: string;
  filterEmptyMessage?: string;
  header: ReactNode;
  children: ReactNode;
  footerColSpan: number;
  pageJumpId: string;
  footerProps: PaginationFooterProps;
};

function TableStatusRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <TableBody>
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={colSpan} className="text-muted-foreground h-24 text-center text-sm">
          {message}
        </TableCell>
      </TableRow>
    </TableBody>
  );
}

export function ProfilePaginatedTableSection({
  title,
  filters,
  showFilters = false,
  isLoading,
  totalCount,
  hasRows,
  hasFilters,
  emptyMessage,
  filterEmptyMessage,
  header,
  children,
  footerColSpan,
  pageJumpId,
  footerProps,
}: Props) {
  const { t } = useI18n();
  const { isAuthenticated, authReady } = useAuth();
  const showToolbar = Boolean(title || (showFilters && authReady && isAuthenticated));

  let statusMessage: string | null = null;
  if (!authReady || (isAuthenticated && isLoading)) {
    statusMessage = t("swap.loading");
  } else if (!isAuthenticated || (totalCount === 0 && !hasFilters)) {
    statusMessage = emptyMessage;
  } else if (!hasRows) {
    statusMessage = filterEmptyMessage ?? t("profile.accountLedgerFilterEmpty");
  }

  return (
    <section className={profileTableSectionClass}>
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title ? <h2 className="text-foreground text-base font-medium">{title}</h2> : <span />}
          {showFilters && authReady && isAuthenticated ? filters : null}
        </div>
      ) : null}

      <div className={showToolbar ? profileTableWrapClass : "w-full min-w-0"}>
        <Table className={profileTableClass}>
          {header}
          {statusMessage ? (
            <TableStatusRow colSpan={footerColSpan} message={statusMessage} />
          ) : (
            <>
              {children}
              <ProfileTablePaginationFooter
                colSpan={footerColSpan}
                pageJumpId={pageJumpId}
                {...footerProps}
              />
            </>
          )}
        </Table>
      </div>
    </section>
  );
}
