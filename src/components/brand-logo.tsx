import { brands, type Brand } from "@/koda/brands";

/** A service's or model family's mark. Marks without a colour of their own follow the text. */
export function BrandLogo({ brand, size = 18, className }: { brand: Brand; size?: number; className?: string }) {
  const { viewBox, body } = brands[brand];
  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden
      className={className}
      style={{ flex: "none" }}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
