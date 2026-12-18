import type { Metadata } from "next";
import "@/features/spatial/styles/spatial.css";

export const metadata: Metadata = {
  title: "Nudge Spatial",
  description:
    "Spatial Liquid Glass workspace for Nudge tasks and AI Assistant",
};

export default function SpatialLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
