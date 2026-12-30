import type { NativeRouteProps } from "@/components/native/registry";
import { LegalDoc } from "./LegalDoc";

export default function RefundPage({ content, config }: NativeRouteProps) {
  return <LegalDoc content={content} config={config} />;
}
