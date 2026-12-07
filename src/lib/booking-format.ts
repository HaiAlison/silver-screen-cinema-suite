const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatVnd(value: number | string | null | undefined): string {
  const amount = typeof value === "string" ? Number(value) : value;
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return "—";
  return vndFormatter.format(amount);
}

export function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function formatLongDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** Local calendar day key (YYYY-MM-DD) used to group showtimes by date. */
export function localDayKey(value: string): string {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dayTabParts(dayKey: string): { weekday: string; day: string; month: string } {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return {
    weekday: new Intl.DateTimeFormat("vi-VN", { weekday: "short" }).format(date),
    day: String(day).padStart(2, "0"),
    month: `Th${month}`,
  };
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} giờ ${rest} phút` : `${rest} phút`;
}

const languageNames: Record<string, string> = {
  vi: "Tiếng Việt",
  en: "Tiếng Anh",
  ko: "Tiếng Hàn",
  ja: "Tiếng Nhật",
  zh: "Tiếng Trung",
  fr: "Tiếng Pháp",
};

export function languageLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return languageNames[code.toLowerCase()] ?? code.toUpperCase();
}

const paymentMethodNames: Record<string, string> = {
  momo: "Ví MoMo",
  zalopay: "ZaloPay",
  vnpay: "VNPAY",
  shopeepay: "ShopeePay",
  credit_card: "Thẻ tín dụng",
  banking: "Chuyển khoản",
  cash: "Tiền mặt tại quầy",
};

export function paymentMethodLabel(method: string): string {
  return paymentMethodNames[method.toLowerCase()] ?? method;
}

const bookingStatusNames: Record<string, string> = {
  pending: "Đang giữ chỗ",
  confirmed: "Đã thanh toán",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
  refunded: "Đã hoàn tiền",
};

export function bookingStatusLabel(status: string): string {
  return bookingStatusNames[status.toLowerCase()] ?? status;
}

export function formatDateTimeVi(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}
