import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Building2, FileText, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useInvoiceReceivers, useIssueInvoice } from "@/hooks/booking-flow-queries";
import type { BookingDetailRecord, InvoiceReceiver, IssueInvoiceDTO } from "@/types/booking.types";

// Same rules as sp_issue_booking_invoice / the CHECKs of INVOICE_RECEIVER and CORPORATE_CLIENT,
// so most mistakes are caught before the request; the procedure stays the final check.
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const TAX_CODE_PATTERN = /^[0-9]{10}(-[0-9]{3})?$/;

type NewInvoiceForm = {
  billing_address: string;
  billing_email: string;
  isCompany: boolean;
  tax_code: string;
  company_name: string;
  representative: string;
};

type FormErrors = Partial<Record<keyof NewInvoiceForm, string | undefined>>;

const emptyForm: NewInvoiceForm = {
  billing_address: "",
  billing_email: "",
  isCompany: false,
  tax_code: "",
  company_name: "",
  representative: "",
};

function validate(form: NewInvoiceForm): FormErrors {
  const errors: FormErrors = {};
  const address = form.billing_address.trim();
  const email = form.billing_email.trim();
  if (address.length < 5) errors.billing_address = "Địa chỉ phải có ít nhất 5 ký tự.";
  else if (address.length > 255) errors.billing_address = "Địa chỉ tối đa 255 ký tự.";
  if (!email) errors.billing_email = "Nhập email nhận hoá đơn.";
  else if (!EMAIL_PATTERN.test(email) || email.length > 100)
    errors.billing_email = "Email không đúng định dạng (vd: ketoan@congty.vn).";
  if (form.isCompany && !TAX_CODE_PATTERN.test(form.tax_code.trim()))
    errors.tax_code = "Mã số thuế gồm 10 chữ số, chi nhánh thêm “-” và 3 chữ số.";
  return errors;
}

function toPayload(form: NewInvoiceForm): IssueInvoiceDTO {
  const payload: IssueInvoiceDTO = {
    billing_address: form.billing_address.trim(),
    billing_email: form.billing_email.trim(),
  };
  if (form.isCompany) {
    payload.tax_code = form.tax_code.trim();
    // Only needed when the tax code is new; the procedure says so if they are missing.
    if (form.company_name.trim()) payload.company_name = form.company_name.trim();
    if (form.representative.trim()) payload.representative = form.representative.trim();
  }
  return payload;
}

/** Why this booking cannot get an invoice, or null when it can. Mirrors the procedure's rules. */
function invoiceBlocker(booking: BookingDetailRecord): string | null {
  if (booking.status.toLowerCase() !== "confirmed")
    return "Chỉ xuất hoá đơn được cho đơn đã thanh toán.";
  if (Number(booking.final_amount) <= 0)
    return "Đơn có tổng tiền 0đ nên không có gì để xuất hoá đơn.";
  return null;
}

export function InvoiceReceiverDetails({ invoice }: { invoice: InvoiceReceiver }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {invoice.tax_code ? (
        <>
          <dd className="font-medium">{invoice.company_name ?? "Doanh nghiệp"}</dd>
          <dd className="text-muted-foreground">
            MST <span className="font-mono">{invoice.tax_code}</span>
            {invoice.representative ? ` · Đại diện: ${invoice.representative}` : ""}
          </dd>
        </>
      ) : (
        <dd className="font-medium">Hoá đơn cá nhân</dd>
      )}
      <dd className="text-muted-foreground">{invoice.billing_address}</dd>
      <dd className="text-muted-foreground">{invoice.billing_email}</dd>
    </dl>
  );
}

/** "Hoá đơn" panel of the booking page: shows the issued invoice, or lets the customer issue one. */
export function BookingInvoiceSection({ booking }: { booking: BookingDetailRecord }) {
  const [open, setOpen] = useState(false);
  const blocker = invoiceBlocker(booking);

  return (
    <section className="rounded-md border border-border p-5">
      <h3 className="mb-3 flex items-center gap-2 font-semibold">
        <FileText className="size-4" />
        Hoá đơn
      </h3>
      {booking.invoice ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Đã xuất hoá đơn
          </p>
          <InvoiceReceiverDetails invoice={booking.invoice} />
        </div>
      ) : blocker ? (
        <p className="text-sm text-muted-foreground">{blocker}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Đơn chưa xuất hoá đơn. Mỗi đơn chỉ xuất được một lần.
          </p>
          <Button className="w-full" onClick={() => setOpen(true)}>
            Xuất hoá đơn
          </Button>
        </div>
      )}
      {!booking.invoice && !blocker && (
        <IssueInvoiceDialog booking={booking} open={open} onOpenChange={setOpen} />
      )}
    </section>
  );
}

function IssueInvoiceDialog({
  booking,
  open,
  onOpenChange,
}: {
  booking: BookingDetailRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const receivers = useInvoiceReceivers(booking.id, open);
  const issue = useIssueInvoice(booking.id);
  const saved = receivers.data ?? [];

  const [mode, setMode] = useState<"saved" | "new">("new");
  const [receiverId, setReceiverId] = useState("");
  const [form, setForm] = useState<NewInvoiceForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});

  // Start from saved details when the customer has some; otherwise from an empty form.
  useEffect(() => {
    if (!open) return;
    setForm({ ...emptyForm, billing_email: booking.customer_email ?? "" });
    setErrors({});
    issue.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const first = saved[0];
    if (open && first) {
      setMode("saved");
      setReceiverId(first.receiver_id);
    } else if (open && receivers.isSuccess) {
      setMode("new");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, receivers.data]);

  const update = <K extends keyof NewInvoiceForm>(key: K, value: NewInvoiceForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    let payload: IssueInvoiceDTO;
    if (mode === "saved") {
      if (!receiverId) return;
      payload = { receiver_id: receiverId };
    } else {
      const found = validate(form);
      setErrors(found);
      if (Object.keys(found).length > 0) return;
      payload = toPayload(form);
    }
    issue.mutate(payload, {
      onSuccess: (result) => {
        toast.success(`Đã xuất hoá đơn cho đơn ${result.booking.booking_code}.`);
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !issue.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Xuất hoá đơn</DialogTitle>
          <DialogDescription>
            Đơn <span className="font-mono">{booking.booking_code}</span>. Sau khi xuất, thông tin
            hoá đơn không đổi được.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5" noValidate>
          {receivers.isLoading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Đang tải thông tin đã lưu…
            </p>
          ) : (
            saved.length > 0 && (
              <RadioGroup
                value={mode}
                onValueChange={(value) => setMode(value as "saved" | "new")}
                className="grid grid-cols-2 gap-2"
              >
                <Label className="flex cursor-pointer items-center gap-2 rounded-md border border-border p-3 text-sm has-[[data-state=checked]]:border-primary">
                  <RadioGroupItem value="saved" />
                  Thông tin đã lưu
                </Label>
                <Label className="flex cursor-pointer items-center gap-2 rounded-md border border-border p-3 text-sm has-[[data-state=checked]]:border-primary">
                  <RadioGroupItem value="new" />
                  Nhập thông tin mới
                </Label>
              </RadioGroup>
            )
          )}
          {receivers.error && (
            <p className="text-sm text-muted-foreground">
              Không tải được thông tin đã lưu, bạn vẫn có thể nhập thông tin mới.
            </p>
          )}

          {mode === "saved" && saved.length > 0 ? (
            <RadioGroup value={receiverId} onValueChange={setReceiverId} className="space-y-2">
              {saved.map((receiver) => (
                <Label
                  key={receiver.receiver_id}
                  className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 font-normal has-[[data-state=checked]]:border-primary"
                >
                  <RadioGroupItem value={receiver.receiver_id} className="mt-0.5" />
                  <span className="flex min-w-0 gap-2">
                    {receiver.tax_code ? (
                      <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    )}
                    <InvoiceReceiverDetails invoice={receiver} />
                  </span>
                </Label>
              ))}
            </RadioGroup>
          ) : (
            <div className="space-y-4">
              <Field label="Email nhận hoá đơn" error={errors.billing_email} htmlFor="inv-email">
                <Input
                  id="inv-email"
                  type="email"
                  value={form.billing_email}
                  onChange={(event) => update("billing_email", event.target.value)}
                  placeholder="ketoan@congty.vn"
                  aria-invalid={Boolean(errors.billing_email)}
                />
              </Field>
              <Field
                label="Địa chỉ xuất hoá đơn"
                error={errors.billing_address}
                htmlFor="inv-address"
              >
                <Input
                  id="inv-address"
                  value={form.billing_address}
                  onChange={(event) => update("billing_address", event.target.value)}
                  placeholder="Số nhà, đường, phường/xã, tỉnh/thành"
                  aria-invalid={Boolean(errors.billing_address)}
                />
              </Field>
              <Label className="flex cursor-pointer items-center gap-2 font-normal">
                <Checkbox
                  checked={form.isCompany}
                  onCheckedChange={(checked) => update("isCompany", checked === true)}
                />
                Xuất hoá đơn cho doanh nghiệp
              </Label>
              {form.isCompany && (
                <div className="space-y-4 rounded-md border border-border p-4">
                  <Field label="Mã số thuế" error={errors.tax_code} htmlFor="inv-tax">
                    <Input
                      id="inv-tax"
                      value={form.tax_code}
                      onChange={(event) => update("tax_code", event.target.value)}
                      placeholder="0312345678 hoặc 0312345678-001"
                      inputMode="numeric"
                      aria-invalid={Boolean(errors.tax_code)}
                    />
                  </Field>
                  <p className="text-xs text-muted-foreground">
                    Nếu mã số thuế đã có trên hệ thống thì có thể bỏ trống hai ô dưới.
                  </p>
                  <Field label="Tên công ty" htmlFor="inv-company">
                    <Input
                      id="inv-company"
                      value={form.company_name}
                      onChange={(event) => update("company_name", event.target.value)}
                    />
                  </Field>
                  <Field label="Người đại diện" htmlFor="inv-rep">
                    <Input
                      id="inv-rep"
                      value={form.representative}
                      onChange={(event) => update("representative", event.target.value)}
                    />
                  </Field>
                </div>
              )}
            </div>
          )}

          {issue.error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
            >
              {issue.error.message}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={issue.isPending}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={issue.isPending || (mode === "saved" && !receiverId) || receivers.isLoading}
            >
              {issue.isPending && <Loader2 className="size-4 animate-spin" />}
              Xuất hoá đơn
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  htmlFor,
  children,
}: {
  label: string;
  error?: string | undefined;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
