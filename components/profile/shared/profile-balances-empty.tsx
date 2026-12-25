import Link from "next/link";

import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";

export function ProfileBalancesEmpty({
  colSpan,
  message,
  href,
  actionLabel,
}: {
  colSpan: number;
  message: string;
  href: string;
  actionLabel: string;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="h-36">
        <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
          <p className="text-muted-foreground text-sm">{message}</p>
          <Button className="h-9 rounded-xl px-4" asChild>
            <Link href={href}>{actionLabel}</Link>
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
