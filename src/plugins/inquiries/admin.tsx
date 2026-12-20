function InquiriesPage() {
  return (
    <iframe
      title="询盘管理"
      src="/admin/consultations"
      style={{
        display: "block",
        width: "100%",
        height: "calc(100vh - 160px)",
        minHeight: "480px",
        border: 0,
      }}
    />
  );
}

export const pages = { "/inquiries": InquiriesPage };
